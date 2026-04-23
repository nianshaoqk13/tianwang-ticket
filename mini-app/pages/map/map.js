const app = getApp();

const STATUS_COLOR = {
  ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c',
  MAINTENANCE: '#e6a23c', DECOMMISSIONED: '#909399',
  CLUSTER: '#409eff', CLUSTER_FAULT: '#f56c6c', CLUSTER_OFFLINE: '#909399',
};

const STATUS_TEXT = {
  ONLINE: '在线', OFFLINE: '离线', FAULT: '故障',
  MAINTENANCE: '维护中', DECOMMISSIONED: '已停用',
};

const FIELD_LABELS = {
  code: '编号', type: '类型', location: '位置', address: '地址', status: '状态',
  ipAddress: 'IP地址', macAddress: 'MAC地址', manufacturer: '品牌', model: '型号',
  serialNumber: '序列号', cableMeters: '放线(米)', powerType: '搭电', meterNo: '表号',
  contactName: '联系人', contactPhone: '联系方式', poleInstalled: '立杆', remark: '备注',
  installDate: '安装日期', lastCheckAt: '最近巡检', categoryName: '设备分类',
};

const SKIP_FIELDS = new Set(['id', 'name', 'longitude', 'latitude', 'createdAt', 'updatedAt',
  'statusColor', 'statusText', 'categoryId', 'category', 'tickets', '_count', '_cluster', '_count', '_devices']);

Page({
  data: {
    latitude: 30.46,
    longitude: 106.63,
    scale: 13,
    markers: [],
    searchKeyword: '',
    searchResults: [],
    showSearchResult: false,
    filterStatus: '',
    onlineCount: 0,
    faultCount: 0,
    offlineCount: 0,
    selectedDevice: null,
    showDevicePanel: false,
    deviceFields: [],
    loading: false,
    areaList: [{ id: '', name: '全部区域' }],
    projectList: [{ id: '', name: '全部项目' }],
    areaIndex: 0,
    projectIndex: 0,
    filterAreaId: '',
    filterProjectId: '',
    totalCount: 0,
    displayCount: 0,
  },

  onShow() {
    if (!app.globalData.token) { wx.redirectTo({ url: '/pages/login/login' }); return; }
    this._lastDevices = [];
    this._lastSelectedMarkerId = -1;
    this._allCategories = [];
    this.setData({
      markers: [], showDevicePanel: false, selectedDevice: null, deviceFields: [],
      filterStatus: '', searchKeyword: '', searchResults: [], showSearchResult: false,
      areaIndex: 0, projectIndex: 0, filterAreaId: '', filterProjectId: '',
      totalCount: 0, displayCount: 0,
    });
    this._init();
  },

  async _init() {
    await this._loadCategories();
    this._loadStats();
    this._loadMarkers();  // BUG FIX: 初始加载必须显式加载 markers，否则地图空白
  },

  async _loadStats() {
    try {
      const res = await app.request({ url: '/devices/stats' });
      const d = res.data || {};
      this.setData({
        onlineCount: d.online || 0,
        faultCount: d.fault || 0,
        offlineCount: (d.offline || 0) + (d.maintenance || 0),
        totalCount: d.total || 0,
      });
    } catch (e) {}
  },

  async _loadCategories() {
    try {
      const res = await app.request({ url: '/device-categories/regions' });
      const regions = res.data || [];
      this._allCategories = regions;
      const areaList = [{ id: '', name: '全部区域' }].concat(regions.map(r => ({ id: r.id, name: r.name })));
      this.setData({ areaList });
    } catch (e) {}
  },

  onAreaChange(e) {
    const idx = Number(e.detail.value);
    const areaId = this.data.areaList[idx].id;
    let projectList = [{ id: '', name: '全部项目' }];
    if (areaId) {
      const area = this._allCategories.find(r => r.id === areaId);
      if (area && area.children) projectList = projectList.concat(area.children.map(c => ({ id: c.id, name: c.name })));
    } else {
      this._allCategories.forEach(r => { if (r.children) projectList = projectList.concat(r.children.map(c => ({ id: c.id, name: c.name }))); });
    }
    this.setData({ areaIndex: idx, projectIndex: 0, filterAreaId: areaId, filterProjectId: '', projectList });
    this._loadMarkers();
  },

  onProjectChange(e) {
    const idx = Number(e.detail.value);
    const projectId = this.data.projectList[idx].id;
    this.setData({ projectIndex: idx, filterProjectId: projectId });
    this._loadMarkers();
  },

  async _loadMarkers() {
    this.setData({ loading: true, showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    this._lastSelectedMarkerId = -1;

    const params = { lightweight: '1' };
    if (this.data.filterStatus) params.status = this.data.filterStatus;
    if (this.data.filterProjectId) params.categoryId = this.data.filterProjectId;
    else if (this.data.filterAreaId) params.categoryId = this.data.filterAreaId;

    try {
      const res = await app.request({ url: '/devices/map', data: params });
      const rawList = res.data || [];
      this._rawDevices = rawList; // 保存原始数据

      // 统计
      const onlineCount = rawList.filter(d => d.status === 'ONLINE').length;
      const faultCount = rawList.filter(d => d.status === 'FAULT').length;
      const offlineCount = rawList.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length;

      // 智能聚合：根据当前 scale 动态决定网格大小
      const scale = this.data.scale || 13;
      const gridSize = this._getGridSize(scale);
      const clustered = this._clusterDevices(rawList, gridSize);
      const ms = this._buildMarkers(clustered);

      this._lastDevices = [];
      clustered.forEach(item => {
        if (item._cluster) {
          this._lastDevices.push(...item._devices);
        } else {
          this._lastDevices.push(item);
        }
      });

      this.setData({
        markers: ms, onlineCount, faultCount, offlineCount, loading: false,
        totalCount: rawList.length, displayCount: ms.length,
      });

      if (ms.length > 0 && !this._mapCentered) {
        const lat = ms.reduce((s, m) => s + m.latitude, 0) / ms.length;
        const lng = ms.reduce((s, m) => s + m.longitude, 0) / ms.length;
        this.setData({ latitude: lat, longitude: lng });
        this._mapCentered = true;
      }
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  // 根据地图缩放级别计算聚合网格大小（度数）
  _getGridSize(scale) {
    // scale 3-5 (全国): 大网格聚合
    // scale 6-10 (城市级): 中等聚合
    // scale 11-14 (区级): 小网格聚合
    // scale 15-18 (街道级): 不聚合或极小网格
    if (scale <= 5) return 0.5;    // ~50km
    if (scale <= 8) return 0.1;    // ~10km
    if (scale <= 10) return 0.05;  // ~5km
    if (scale <= 12) return 0.02;  // ~2km
    if (scale <= 14) return 0.005; // ~500m
    if (scale <= 16) return 0.001; // ~100m
    return 0;  // scale 17-18 不聚合，显示全部
  },

  // 聚合设备到网格
  _clusterDevices(devices, gridSize) {
    if (gridSize === 0 || devices.length <= 50) return devices;

    const grid = {};
    devices.forEach(d => {
      const lat = Number(d.latitude);
      const lng = Number(d.longitude);
      if (isNaN(lat) || isNaN(lng)) return;
      const key = Math.floor(lat / gridSize) + '_' + Math.floor(lng / gridSize);
      if (!grid[key]) grid[key] = [];
      grid[key].push(d);
    });

    const result = [];
    for (const key in grid) {
      const group = grid[key];
      if (group.length === 1) {
        result.push(group[0]);
      } else {
        // 计算聚合中心点
        const avgLat = group.reduce((s, d) => s + Number(d.latitude), 0) / group.length;
        const avgLng = group.reduce((s, d) => s + Number(d.longitude), 0) / group.length;
        // 判断聚合状态：有故障>有离线>在线
        let clusterStatus = 'CLUSTER';
        if (group.some(d => d.status === 'FAULT')) clusterStatus = 'CLUSTER_FAULT';
        else if (group.some(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE')) clusterStatus = 'CLUSTER_OFFLINE';
        result.push({
          id: group[0].id,
          name: group[0].name,
          status: clusterStatus,
          latitude: avgLat,
          longitude: avgLng,
          _cluster: true,
          _count: group.length,
          _devices: group,
        });
      }
    }
    return result;
  },

  // 将设备数据转为地图 markers
  _buildMarkers(devices) {
    const ms = [];
    devices.forEach((d, i) => {
      const lat = Number(d.latitude);
      const lng = Number(d.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      if (d._cluster) {
        ms.push({
          id: i, isCluster: true, clusterDevices: d._devices,
          latitude: lat, longitude: lng,
          width: 40, height: 40,
          iconPath: d.status === 'CLUSTER_FAULT' ? '/static/marker-cluster-fault.png' :
                    d.status === 'CLUSTER_OFFLINE' ? '/static/marker-cluster-offline.png' :
                    '/static/marker-cluster.png',
          label: {
            content: String(d._count),
            fontSize: 11, color: '#fff',
            anchorX: 20, anchorY: 20,
            borderRadius: 20, bgColor: 'transparent', padding: 0,
          },
        });
      } else {
        ms.push({
          id: i, deviceId: d.id,
          latitude: lat, longitude: lng,
          iconPath: '/static/marker-' + (d.status || 'ONLINE').toLowerCase() + '.png',
          width: 24, height: 32,
        });
      }
    });
    return ms;
  },

  // 地图区域变化时重新聚合
  onRegionChange(e) {
    if (e.type === 'end' && e.detail) {
      const newScale = e.detail.scale;
      if (newScale && Math.abs(newScale - (this._lastScale || 13)) >= 1) {
        this._lastScale = newScale;
        this.setData({ scale: newScale });
        // 用原始数据重新聚合
        if (this._rawDevices) {
          const gridSize = this._getGridSize(newScale);
          const clustered = this._clusterDevices(this._rawDevices, gridSize);
          const ms = this._buildMarkers(clustered);
          this._lastDevices = [];
          clustered.forEach(item => {
            if (item._cluster) { this._lastDevices.push(...item._devices); }
            else { this._lastDevices.push(item); }
          });
          this.setData({ markers: ms, displayCount: ms.length });
        }
      }
    }
  },
  _highlightMarker(markers, selectedIdx) {
    return markers.map((m, i) => {
      if (i === selectedIdx) return Object.assign({}, m, { width: 32, height: 42, zIndex: 99 });
      return Object.assign({}, m, { width: 24, height: 32, zIndex: m.id });
    });
  },

  async _openPanel(device, markerIdx) {
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    const currentMarkers = this.data.markers || [];
    if (markerIdx !== undefined && currentMarkers.length) {
      this.setData({ markers: this._highlightMarker(currentMarkers, markerIdx) });
    }
    if (device.latitude && device.longitude) {
      this.setData({ latitude: Number(device.latitude), longitude: Number(device.longitude), scale: 17 });
    }
    try {
      const res = await app.request({ url: '/devices/' + device.id });
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      this.setData({ selectedDevice: full, deviceFields: this._buildFields(full), showDevicePanel: true });
    } catch (e) {
      device.statusText = STATUS_TEXT[device.status] || device.status;
      device.statusColor = STATUS_COLOR[device.status] || '#909399';
      this.setData({ selectedDevice: device, deviceFields: this._buildFields(device), showDevicePanel: true });
    }
  },

  onMarkerTap(e) {
    const markerId = e.markerId;
    const marker = (this.data.markers || []).find(m => m.id === markerId);
    if (!marker) return;
    const markerIdx = (this.data.markers || []).findIndex(m => m.id === markerId);

    // 聚合标记：展开子设备
    if (marker.isCluster && marker.clusterDevices) {
      const items = marker.clusterDevices;
      const ms = (this.data.markers || []).filter(m => m.id !== markerId);
      items.forEach((d, i) => {
        ms.push({
          id: ms.length, deviceId: d.id,
          latitude: Number(d.latitude), longitude: Number(d.longitude),
          iconPath: '/static/marker-' + (d.status || 'ONLINE').toLowerCase() + '.png',
          width: 24, height: 32,
        });
      });
      this.setData({ markers: ms, displayCount: ms.length });
      // 居中到聚合位置
      this.setData({ latitude: marker.latitude, longitude: marker.longitude, scale: 16 });
      // 保存展开的设备
      this._lastDevices = items;
      return;
    }

    const device = (this._lastDevices || []).find(d => d.id === marker.deviceId);
    if (!device) return;
    if (this._lastSelectedMarkerId === markerId && this.data.showDevicePanel) {
      wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + device.id });
      return;
    }
    this._lastSelectedMarkerId = markerId;
    this._openPanel(device, markerIdx);
  },

  onMapTap() {
    if (this.data.showDevicePanel) {
      this._lastSelectedMarkerId = -1;
      const markers = (this.data.markers || []).map(m => Object.assign({}, m, { width: 24, height: 32, zIndex: m.id }));
      this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], markers });
    }
  },

  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const next = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus: next });
    this._mapCentered = false;
    this._loadMarkers();
  },

  onSearchInput(e) {
    const keyword = (e.detail.value || '').trim();
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false });
      this._loadMarkers(); // BUG FIX: 清空搜索时重新加载全部 markers
      return;
    }
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], searchResults: [] });
    this._lastSelectedMarkerId = -1;
    app.request({ url: '/devices/search', data: { keyword } }).then(res => {
      this.setData({ searchResults: res.data || [], showSearchResult: true });
    }).catch(() => {});
  },

  onResultTap(e) {
    const device = e.currentTarget.dataset.device;
    if (!device) return;
    this.setData({ showSearchResult: false, searchKeyword: '', searchResults: [] });
    if (!device.latitude || !device.longitude) { wx.showToast({ title: '该设备无坐标', icon: 'none' }); return; }
    this._lastDevices = [device];
    this._lastSelectedMarkerId = 0;
    const marker = {
      id: 0, deviceId: device.id,
      latitude: Number(device.latitude), longitude: Number(device.longitude),
      iconPath: '/static/marker-' + (device.status || 'ONLINE').toLowerCase() + '.png',
      width: 24, height: 32,
    };
    this.setData({ markers: [marker] });
    this._openPanel(device, 0);
  },

  onClosePanel() {
    this._lastSelectedMarkerId = -1;
    const markers = (this.data.markers || []).map(m => Object.assign({}, m, { width: 24, height: 32, zIndex: m.id }));
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], markers });
  },
  onPanelEdit() { if (this.data.selectedDevice) wx.navigateTo({ url: '/pages/device-edit/device-edit?id=' + this.data.selectedDevice.id }); },
  onPanelDetail() { if (this.data.selectedDevice) wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + this.data.selectedDevice.id }); },
  onPanelTicket() { const d = this.data.selectedDevice; if (d) wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + d.id + '&deviceName=' + d.name }); },
  onNavigate() {
    const d = this.data.selectedDevice;
    if (!d || !d.latitude) return;
    wx.openLocation({ latitude: Number(d.latitude), longitude: Number(d.longitude), name: d.name, scale: 18 });
  },
  onLocate() {
    wx.getLocation({
      type: 'gcj02',
      success: r => this.setData({ latitude: r.latitude, longitude: r.longitude, scale: 15 }),
      fail: () => wx.showToast({ title: '无法获取位置', icon: 'none' }),
    });
  },
});
