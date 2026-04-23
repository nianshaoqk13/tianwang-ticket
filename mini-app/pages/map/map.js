const app = getApp();

const STATUS_TEXT = {
  ONLINE: '在线', OFFLINE: '待新建', FAULT: '故障',
  MAINTENANCE: '维护中', DECOMMISSIONED: '已停用',
};
const STATUS_COLOR = {
  ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c',
  MAINTENANCE: '#e6a23c', DECOMMISSIONED: '#909399',
};
const FIELD_LABELS = {
  code: '编号', type: '类型', location: '位置', address: '地址', status: '状态',
  ipAddress: 'IP地址', macAddress: 'MAC地址', manufacturer: '品牌', model: '型号',
  serialNumber: '序列号', cableMeters: '放线(米)', powerType: '搭电', meterNo: '表号',
  contactName: '联系人', contactPhone: '联系方式', poleInstalled: '立杆', remark: '备注',
  installDate: '安装日期', lastCheckAt: '最近巡检', categoryName: '设备分类',
};
const SKIP_FIELDS = new Set(['id', 'name', 'longitude', 'latitude', 'createdAt', 'updatedAt',
  'statusColor', 'statusText', 'categoryId', 'category', 'tickets', '_count', '_cluster', '_devices']);

// 限制最大显示 markers 数量，超出时按距离截取
// 聚合配置
const CLUSTER_ENABLED = true;
const MIN_ZOOM_FOR_INDIVIDUAL = 17; // 缩放>=17时显示单个marker
const CLUSTER_COLORS = { FAULT: '#f56c6c', OFFLINE: '#909399', MAINTENANCE: '#e6a23c', ONLINE: '#67c23a' };

Page({
  data: {
    latitude: 30.46, longitude: 106.63, scale: 13,
    markers: [],
    searchKeyword: '', searchResults: [], showSearchResult: false,
    filterStatus: '',
    onlineCount: 0, faultCount: 0, offlineCount: 0,
    selectedDevice: null, showDevicePanel: false, deviceFields: [],
    loading: false,
    areaList: [{ id: '', name: '全部区域' }],
    projectList: [{ id: '', name: '全部项目' }],
    areaIndex: 0, projectIndex: 0, filterAreaId: '', filterProjectId: '',
    totalCount: 0, displayCount: 0,
    truncated: false,  // 是否被截取
    myLatitude: 0, myLongitude: 0, hasLocation: false,
    statusBarHeight: 44,
  },

  onShow() {
    if (!app.globalData.token) { wx.redirectTo({ url: '/pages/login/login' }); return; }
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 });
    this._lastDevices = [];
    this._lastSelectedIdx = -1;
    this._allCategories = [];
    this._rawDevices = [];
    this.setData({
      markers: [], showDevicePanel: false, selectedDevice: null, deviceFields: [],
      filterStatus: '', searchKeyword: '', searchResults: [], showSearchResult: false,
      areaIndex: 0, projectIndex: 0, filterAreaId: '', filterProjectId: '',
      totalCount: 0, displayCount: 0, truncated: false,
    });
    this._init();
    this._getLocation();
  },

  // 获取用户位置
  _getLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: r => {
        this.setData({ myLatitude: r.latitude, myLongitude: r.longitude, hasLocation: true });
      },
      fail: () => {},
    });
  },

  async _init() {
    await this._loadCategories();
    this._loadStats();
    this._loadMarkers();
  },

  async _loadStats() {
    try {
      const res = await app.request({ url: '/devices/stats' });
      const d = res.data || {};
      this.setData({
        onlineCount: d.online || 0, faultCount: d.fault || 0,
        offlineCount: d.offline || 0, totalCount: d.total || 0,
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
    this.setData({ projectIndex: idx, filterProjectId: this.data.projectList[idx].id });
    this._loadMarkers();
  },

  async _loadMarkers() {
    this.setData({ loading: true, showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    this._lastSelectedIdx = -1;

    const params = { lightweight: '1' };
    if (this.data.filterStatus) params.status = this.data.filterStatus;
    if (this.data.filterProjectId) params.categoryId = this.data.filterProjectId;
    else if (this.data.filterAreaId) params.categoryId = this.data.filterAreaId;

    try {
      const res = await app.request({ url: '/devices/map', data: params });
      const rawList = res.data || [];
      this._rawDevices = rawList;

      const ms = this._buildMarkers(rawList);
      this._lastDevices = rawList;

      this.setData({
        markers: ms, loading: false,
        totalCount: rawList.length, displayCount: rawList.length, truncated: false,
      });

      // 首次加载居中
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

  _buildMarkers(devices) {
    const zoom = this.data.scale || 13;
    // 高缩放级别：直接显示单个marker
    if (zoom >= MIN_ZOOM_FOR_INDIVIDUAL || devices.length <= 80) {
      return this._buildIndividualMarkers(devices);
    }
    // 低缩放级别：聚合
    return this._buildClusterMarkers(devices, zoom);
  },

  _buildIndividualMarkers(devices) {
    const ms = [];
    for (let i = 0; i < devices.length; i++) {
      const d = devices[i];
      const lat = Number(d.latitude), lng = Number(d.longitude);
      if (isNaN(lat) || isNaN(lng)) continue;
      ms.push({
        id: i, deviceId: d.id, latitude: lat, longitude: lng,
        iconPath: '/static/marker-' + (d.status || 'ONLINE').toLowerCase() + '.png',
        width: 24, height: 32,
      });
    }
    return ms;
  },

  _buildClusterMarkers(devices, zoom) {
    // 根据缩放级别确定网格大小（经纬度度数）
    const gridSize = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.003, 0.002][Math.min(zoom - 3, 9)] || 0.01;
    const clusters = {};

    for (const d of devices) {
      const lat = Number(d.latitude), lng = Number(d.longitude);
      if (isNaN(lat) || isNaN(lng)) continue;
      const key = Math.floor(lat / gridSize) + ',' + Math.floor(lng / gridSize);
      if (!clusters[key]) {
        clusters[key] = { lat: 0, lng: 0, count: 0, statuses: {}, devices: [] };
      }
      const c = clusters[key];
      c.lat += lat;
      c.lng += lng;
      c.count++;
      c.statuses[d.status] = (c.statuses[d.status] || 0) + 1;
      if (c.devices.length < 5) c.devices.push(d);
    }

    const ms = [];
    let id = 0;
    for (const key of Object.keys(clusters)) {
      const c = clusters[key];
      const avgLat = c.lat / c.count;
      const avgLng = c.lng / c.count;

      if (c.count === 1) {
        // 单个设备：显示正常marker
        const d = c.devices[0];
        ms.push({
          id: id++, deviceId: d.id, latitude: avgLat, longitude: avgLng,
          iconPath: '/static/marker-' + (d.status || 'ONLINE').toLowerCase() + '.png',
          width: 24, height: 32,
        });
      } else {
        // 聚合：显示数字+主状态颜色
        let dominantStatus = 'ONLINE';
        let maxCount = 0;
        for (const [status, count] of Object.entries(c.statuses)) {
          if (count > maxCount) { maxCount = count; dominantStatus = status; }
        }
        // 有故障设备时优先显示故障色
        if (c.statuses.FAULT) dominantStatus = 'FAULT';
        else if (c.statuses.OFFLINE) dominantStatus = 'OFFLINE';

        const color = CLUSTER_COLORS[dominantStatus] || '#1890ff';
        const size = c.count > 50 ? 56 : c.count > 10 ? 48 : 40;
        ms.push({
          id: id++, latitude: avgLat, longitude: avgLng,
          iconPath: '/static/marker-cluster-' + dominantStatus.toLowerCase() + '.png',
          width: size, height: size,
          callout: {
            content: String(c.count),
            display: 'ALWAYS',
            fontSize: 12,
            color: '#ffffff',
            bgColor: color,
            borderRadius: 20,
            padding: 4,
            textAlign: 'center',
          },
          // 存储聚合信息供点击用
          _cluster: { count: c.count, devices: c.devices, statuses: c.statuses },
        });
      }
    }
    this._clusters = clusters;
    return ms;
  },

  onRegionChange(e) {
    // 缩放变化时重新构建markers（切换聚合/单个模式）
    if (e.type === 'end' && e.causedBy === 'scale') {
      const mapCtx = wx.createMapContext('deviceMap', this);
      mapCtx.getScale({
        success: (res) => {
          const newScale = res.scale || this.data.scale;
          if (newScale !== this.data.scale) {
            this.setData({ scale: newScale });
            if (this._rawDevices && this._rawDevices.length > 0) {
              const ms = this._buildMarkers(this._rawDevices);
              this.setData({ markers: ms });
            }
          }
        },
      });
    }
  },

  _highlightMarker(selectedIdx) {
    const markers = this.data.markers || [];
    const prev = this._lastSelectedIdx;
    const updates = {};
    if (prev >= 0 && prev < markers.length && prev !== selectedIdx) {
      updates[`markers[${prev}].width`] = 24;
      updates[`markers[${prev}].height`] = 32;
      updates[`markers[${prev}].zIndex`] = markers[prev].id;
    }
    if (selectedIdx >= 0 && selectedIdx < markers.length) {
      updates[`markers[${selectedIdx}].width`] = 32;
      updates[`markers[${selectedIdx}].height`] = 42;
      updates[`markers[${selectedIdx}].zIndex`] = 99;
    }
    this._lastSelectedIdx = selectedIdx;
    if (Object.keys(updates).length) this.setData(updates);
  },

  _resetHighlight() {
    const markers = this.data.markers || [];
    const prev = this._lastSelectedIdx;
    if (prev >= 0 && prev < markers.length) {
      this.setData({
        [`markers[${prev}].width`]: 24,
        [`markers[${prev}].height`]: 32,
        [`markers[${prev}].zIndex`]: markers[prev].id,
      });
    }
    this._lastSelectedIdx = -1;
  },

  async _openPanel(device, markerIdx) {
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    if (markerIdx !== undefined) this._highlightMarker(markerIdx);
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

  _buildFields(device) {
    const fields = [];
    for (const key of Object.keys(device)) {
      if (SKIP_FIELDS.has(key)) continue;
      let v = device[key];
      if (v === null || v === undefined || v === '') continue;
      if (key === 'status') v = STATUS_TEXT[v] || v;
      if (key === 'poleInstalled') v = v ? '已立杆' : '未立杆';
      if (key === 'type') v = { FAULT_REPAIR:'故障维修',REGULAR_MAINT:'定期维护',EMERGENCY:'紧急抢修',INSPECTION:'巡检',UPGRADE:'升级改造',NEW_BUILD:'新建建设',OTHER:'其他' }[v] || v;
      const label = FIELD_LABELS[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
      fields.push({ key, label, value: String(v), isStatus: key === 'status' });
    }
    return fields;
  },

  onMarkerTap(e) {
    const markerId = e.markerId;
    const markers = this.data.markers || [];
    const markerIdx = markers.findIndex(m => m.id === markerId);
    if (markerIdx < 0) return;
    const marker = markers[markerIdx];

    // 聚合marker：放大到该区域
    if (marker._cluster) {
      const newScale = Math.min((this.data.scale || 13) + 3, 20);
      this.setData({ latitude: marker.latitude, longitude: marker.longitude, scale: newScale });
      return;
    }

    const device = (this._lastDevices || []).find(d => d.id === marker.deviceId);
    if (!device) return;
    if (this._lastSelectedIdx === markerIdx && this.data.showDevicePanel) {
      wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + device.id });
      return;
    }
    this._openPanel(device, markerIdx);
  },

  onMapTap() {
    if (this.data.showDevicePanel) {
      this._resetHighlight();
      this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    }
  },

  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const next = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus: next });
    this._mapCentered = false;
    this._loadMarkers();
  },

  _searchTimer: null,
  onSearchInput(e) {
    const keyword = (e.detail.value || '').trim();
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false });
      this._loadMarkers();
      return;
    }
    // 防抖 300ms
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });
      this._lastSelectedIdx = -1;
      app.request({ url: '/devices/search', data: { keyword } }).then(res => {
        this._searchResults = res.data || [];
        this.setData({ searchResults: this._searchResults.map((d, i) => ({ ...d, _idx: i })), showSearchResult: true });
      }).catch(() => {});
    }, 300);
  },

  onResultTap(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const device = (this._searchResults || [])[idx];
    if (!device) return;
    this.setData({ showSearchResult: false, searchKeyword: '', searchResults: [] });
    if (!device.latitude || !device.longitude) { wx.showToast({ title: '该设备无坐标', icon: 'none' }); return; }
    this._lastDevices = [device];
    this._lastSelectedIdx = 0;
    this.setData({
      markers: [{
        id: 0, deviceId: device.id,
        latitude: Number(device.latitude), longitude: Number(device.longitude),
        iconPath: '/static/marker-' + (device.status || 'ONLINE').toLowerCase() + '.png',
        width: 24, height: 32,
      }],
    });
    this._openPanel(device, 0);
  },

  onClosePanel() {
    this._resetHighlight();
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });
  },
  onPanelEdit() { if (this.data.selectedDevice) wx.navigateTo({ url: '/pages/device-edit/device-edit?id=' + this.data.selectedDevice.id }); },
  onPanelDetail() { if (this.data.selectedDevice) wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + this.data.selectedDevice.id }); },
  onPanelTicket() { const d = this.data.selectedDevice; if (d) wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + d.id + '&deviceName=' + d.name }); },
  onNavigate() {
    const d = this.data.selectedDevice;
    if (!d || !d.latitude) return;
    wx.openLocation({ latitude: Number(d.latitude), longitude: Number(d.longitude), name: d.name, scale: 18 });
  },

  // 定位到我的位置
  onLocate() {
    if (this.data.hasLocation) {
      this.setData({ latitude: this.data.myLatitude, longitude: this.data.myLongitude, scale: 15 });
    } else {
      wx.getLocation({
        type: 'gcj02',
        success: r => {
          this.setData({ latitude: r.latitude, longitude: r.longitude, scale: 15, myLatitude: r.latitude, myLongitude: r.longitude, hasLocation: true });
        },
        fail: () => wx.showToast({ title: '无法获取位置，请检查权限', icon: 'none' }),
      });
    }
  },

  // 刷新地图（重新加载 markers）
  onRefresh() {
    this._mapCentered = false;
    this._loadMarkers();
  },
});
