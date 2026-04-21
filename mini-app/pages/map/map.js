const app = getApp();

const STATUS_COLOR = {
  ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c',
  MAINTENANCE: '#e6a23c', DECOMMISSIONED: '#909399',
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
  'statusColor', 'statusText', 'categoryId', 'category', 'tickets', '_count']);

const MAX_MARKERS = 500;

// 网格聚合参数
const GRID_SIZE = 0.005; // ~500m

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
    showAllWarning: false,
  },

  onShow() {
    if (!app.globalData.token) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this._lastFilterDevices = [];
    this._lastSelectedMarkerId = -1;
    this._allCategories = [];
    this.setData({
      markers: [], showDevicePanel: false, selectedDevice: null, deviceFields: [],
      filterStatus: '', searchKeyword: '', searchResults: [], showSearchResult: false,
      areaIndex: 0, projectIndex: 0, filterAreaId: '', filterProjectId: '',
      totalCount: 0, displayCount: 0, showAllWarning: false,
    });
    this._init();
  },

  async _init() {
    await this._loadCategories();
    this._loadStats();
  },

  // 用轻量 stats API 获取数量（不加载全部设备）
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
    } catch (e) { /* silent */ }
  },

  async _loadCategories() {
    try {
      const res = await app.request({ url: '/device-categories/regions' });
      const regions = res.data || [];
      this._allCategories = regions;
      const areaList = [{ id: '', name: '全部区域' }].concat(regions.map(r => ({ id: r.id, name: r.name })));
      this.setData({ areaList });
    } catch (e) { /* silent */ }
  },

  onAreaChange(e) {
    const idx = Number(e.detail.value);
    const areaId = this.data.areaList[idx].id;
    let projectList = [{ id: '', name: '全部项目' }];
    if (areaId) {
      const area = this._allCategories.find(r => r.id === areaId);
      if (area && area.children) {
        projectList = projectList.concat(area.children.map(c => ({ id: c.id, name: c.name })));
      }
    } else {
      this._allCategories.forEach(r => {
        if (r.children) projectList = projectList.concat(r.children.map(c => ({ id: c.id, name: c.name })));
      });
    }
    this.setData({ areaIndex: idx, projectIndex: 0, filterAreaId: areaId, filterProjectId: '', projectList });
    this._loadAllMarkers();
  },

  onProjectChange(e) {
    const idx = Number(e.detail.value);
    const projectId = this.data.projectList[idx].id;
    this.setData({ projectIndex: idx, filterProjectId: projectId });
    this._loadAllMarkers();
  },

  async _loadAllMarkers() {
    this.setData({ loading: true, showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    this._lastSelectedMarkerId = -1;

    const params: any = { lightweight: '1' }; // 轻量模式：只返回必要字段
    if (this.data.filterStatus) params.status = this.data.filterStatus;
    if (this.data.filterProjectId) params.categoryId = this.data.filterProjectId;
    else if (this.data.filterAreaId) params.categoryId = this.data.filterAreaId;

    try {
      const res = await app.request({ url: '/devices/map', data: params });
      const list = res.data || [];
      this._lastFilterDevices = list;

      // 统计（基于轻量数据）
      const onlineCount = list.filter(d => d.status === 'ONLINE').length;
      const faultCount = list.filter(d => d.status === 'FAULT').length;
      const offlineCount = list.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length;

      // 网格聚合
      const validDevices = list.filter(d => d.latitude && d.longitude);
      const clustered = this._clusterDevices(validDevices);

      if (clustered.length <= MAX_MARKERS) {
        // 不需要聚合，直接显示
        const ms = clustered.map((d, i) => this._makeMarker(d, i));
        this.setData({
          markers: ms, onlineCount, faultCount, offlineCount, loading: false,
          totalCount: list.length, displayCount: ms.length, showAllWarning: false,
        });
        if (ms.length > 0 && !this._mapCentered) {
          const lat = ms.reduce((s, m) => s + m.latitude, 0) / ms.length;
          const lng = ms.reduce((s, m) => s + m.longitude, 0) / ms.length;
          this.setData({ latitude: lat, longitude: lng });
          this._mapCentered = true;
        }
      } else {
        // 超过 MAX_MARKERS，做网格聚合
        const grid = this._buildGrid(clustered);
        const markers = [];
        for (const key of Object.keys(grid)) {
          const items = grid[key];
          if (items.length === 1) {
            markers.push(this._makeMarker(items[0], markers.length));
          } else {
            // 聚合标记
            const avgLat = items.reduce((s, d) => s + Number(d.latitude), 0) / items.length;
            const avgLng = items.reduce((s, d) => s + Number(d.longitude), 0) / items.length;
            const hasFault = items.some(d => d.status === 'FAULT');
            const allOffline = items.every(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE');
            markers.push({
              id: markers.length,
              clusterId: key,
              latitude: avgLat,
              longitude: avgLng,
              width: 36, height: 36,
              iconPath: hasFault ? '/static/marker-cluster-fault.png' :
                        allOffline ? '/static/marker-cluster-offline.png' :
                        '/static/marker-cluster.png',
              label: { content: String(items.length), fontSize: 11, color: '#fff', anchorX: 18, anchorY: 18, borderRadius: 18, bgColor: hasFault ? '#f56c6c' : allOffline ? '#909399' : '#409eff', padding: 4 },
              _clusterDevices: items,
            });
          }
        }
        this.setData({
          markers, onlineCount, faultCount, offlineCount, loading: false,
          totalCount: list.length, displayCount: clustered.length, showAllWarning: true,
        });
        if (!this._mapCentered && markers.length > 0) {
          const lat = markers.reduce((s, m) => s + m.latitude, 0) / markers.length;
          const lng = markers.reduce((s, m) => s + m.longitude, 0) / markers.length;
          this.setData({ latitude: lat, longitude: lng });
          this._mapCentered = true;
        }
      }
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  // 网格聚合
  _clusterDevices(devices) {
    if (devices.length <= MAX_MARKERS) return devices;
    return devices; // _buildGrid handles it
  },

  _buildGrid(devices) {
    const grid = {};
    for (const d of devices) {
      const lat = Number(d.latitude);
      const lng = Number(d.longitude);
      const key = Math.floor(lat / GRID_SIZE) + ',' + Math.floor(lng / GRID_SIZE);
      if (!grid[key]) grid[key] = [];
      grid[key].push(d);
    }
    return grid;
  },

  _buildFields(device) {
    const fields = [];
    for (const key of Object.keys(device)) {
      if (SKIP_FIELDS.has(key)) continue;
      let v = device[key];
      if (v === null || v === undefined || v === '') continue;
      if (typeof v === 'object') continue;
      let label = FIELD_LABELS[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
      if (key === 'status') v = STATUS_TEXT[v] || v;
      else if (key === 'poleInstalled') v = v ? '已立杆' : '未立杆';
      else if (['installDate', 'lastCheckAt'].includes(key)) v = v ? v.split('T')[0] : '';
      else if (key === 'powerType') v = { open_meter: '开表', negotiate: '协商用电', other: '其他' }[v] || v;
      else if (['cableMeters', 'altitude'].includes(key)) v = v + 'm';
      if (!v && v !== 0) continue;
      fields.push({ key, label, value: String(v), isStatus: key === 'status' });
    }
    return fields;
  },

  _makeMarker(device, idx) {
    return {
      id: idx,
      deviceId: device.id,
      latitude: Number(device.latitude),
      longitude: Number(device.longitude),
      iconPath: '/static/marker-' + (device.status || 'ONLINE').toLowerCase() + '.png',
      width: 24, height: 32,
    };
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

    // 聚合标记点击：展开显示子设备
    if (marker.clusterId) {
      const items = marker._clusterDevices || [];
      if (items.length <= 5) {
        // 少量设备：直接展开为单独标记
        const ms = (this.data.markers || []).filter(m => m.id !== markerId);
        items.forEach((d, i) => ms.push(this._makeMarker(d, ms.length)));
        this.setData({ markers: ms, displayCount: ms.length });
        this._mapCentered = true;
      } else {
        // 大量设备：缩小到该区域
        const lat = items.reduce((s, d) => s + Number(d.latitude), 0) / items.length;
        const lng = items.reduce((s, d) => s + Number(d.longitude), 0) / items.length;
        this.setData({ latitude: lat, longitude: lng, scale: 16 });
        // 替换聚合标记为子标记
        const ms = (this.data.markers || []).filter(m => m.id !== markerId);
        items.slice(0, 50).forEach((d, i) => ms.push(this._makeMarker(d, ms.length)));
        this.setData({ markers: ms });
      }
      return;
    }

    const device = (this._lastFilterDevices || []).find(d => d.id === marker.deviceId);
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
    this._loadAllMarkers();
  },

  onSearchInput(e) {
    const keyword = (e.detail.value || '').trim();
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false });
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
    if (!device.latitude || !device.longitude) {
      wx.showToast({ title: '该设备无坐标', icon: 'none' });
      return;
    }
    const marker = this._makeMarker(device, 0);
    this._lastFilterDevices = [device];
    this._lastSelectedMarkerId = 0;
    this.setData({ markers: [marker] });
    this._openPanel(device, 0);
  },

  onClosePanel() {
    this._lastSelectedMarkerId = -1;
    const markers = (this.data.markers || []).map(m => Object.assign({}, m, { width: 24, height: 32, zIndex: m.id }));
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], markers });
  },
  onPanelEdit() {
    if (this.data.selectedDevice) wx.navigateTo({ url: '/pages/device-edit/device-edit?id=' + this.data.selectedDevice.id });
  },
  onPanelDetail() {
    if (this.data.selectedDevice) wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + this.data.selectedDevice.id });
  },
  onPanelTicket() {
    const d = this.data.selectedDevice;
    if (d) wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + d.id + '&deviceName=' + d.name });
  },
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
