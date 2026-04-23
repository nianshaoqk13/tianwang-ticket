const app = getApp();

const STATUS_TEXT = {
  ONLINE: '在线', OFFLINE: '离线', FAULT: '故障',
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
  },

  onShow() {
    if (!app.globalData.token) { wx.redirectTo({ url: '/pages/login/login' }); return; }
    this._lastDevices = [];
    this._lastSelectedIdx = -1;
    this._allCategories = [];
    this._rawDevices = [];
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
    this._loadMarkers();
  },

  async _loadStats() {
    try {
      const res = await app.request({ url: '/devices/stats' });
      const d = res.data || {};
      this.setData({
        onlineCount: d.online || 0, faultCount: d.fault || 0,
        offlineCount: (d.offline || 0) + (d.maintenance || 0), totalCount: d.total || 0,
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

      const onlineCount = rawList.filter(d => d.status === 'ONLINE').length;
      const faultCount = rawList.filter(d => d.status === 'FAULT').length;
      const offlineCount = rawList.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length;

      // 直接构建 markers，不做聚合（避免卡顿和跳动）
      const ms = this._buildMarkers(rawList);
      this._lastDevices = rawList;

      this.setData({
        markers: ms, onlineCount, faultCount, offlineCount, loading: false,
        totalCount: rawList.length, displayCount: ms.length,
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

  // 纯构建 markers，无聚合
  _buildMarkers(devices) {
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

  // 不做任何处理，只记录 scale 变化，不触发重建
  onRegionChange(e) {
    // 空实现 — 不重建 markers，避免跳动
  },

  // 选中 marker 高亮
  _highlightMarker(selectedIdx) {
    const markers = this.data.markers || [];
    const prev = this._lastSelectedIdx;
    const updates = {};
    // 恢复上一个
    if (prev >= 0 && prev < markers.length && prev !== selectedIdx) {
      updates[`markers[${prev}].width`] = 24;
      updates[`markers[${prev}].height`] = 32;
      updates[`markers[${prev}].zIndex`] = markers[prev].id;
    }
    // 放大当前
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
    const device = (this._lastDevices || []).find(d => d.id === marker.deviceId);
    if (!device) return;
    // 再次点击同一 marker → 跳转详情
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

  onSearchInput(e) {
    const keyword = (e.detail.value || '').trim();
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false });
      this._loadMarkers();
      return;
    }
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], searchResults: [] });
    this._lastSelectedIdx = -1;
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
  onLocate() {
    wx.getLocation({
      type: 'gcj02',
      success: r => this.setData({ latitude: r.latitude, longitude: r.longitude, scale: 15 }),
      fail: () => wx.showToast({ title: '无法获取位置', icon: 'none' }),
    });
  },
});
