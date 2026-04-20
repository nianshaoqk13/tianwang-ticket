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

Page({
  data: {
    latitude: 30.55,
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
  },

  // ---------- 生命周期 ----------
  onShow() {
    if (!app.globalData.token) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this._lastFilterDevices = [];
    this._lastAllDevices = [];
    this._lastSelectedMarkerId = -1;
    this.setData({
      markers: [],
      showDevicePanel: false,
      selectedDevice: null,
      deviceFields: [],
      filterStatus: '',
      searchKeyword: '',
      searchResults: [],
      showSearchResult: false,
    });
    this._loadStats();
  },

  // ---------- 统计 ----------
  async _loadStats() {
    try {
      const res = await app.request({ url: '/devices/map' });
      const list = res.data || [];
      this._lastAllDevices = list;
      this.setData({
        onlineCount: list.filter(d => d.status === 'ONLINE').length,
        faultCount: list.filter(d => d.status === 'FAULT').length,
        offlineCount: list.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
      });
      const withCoord = list.filter(d => d.latitude && d.longitude);
      if (withCoord.length) {
        const lat = withCoord.reduce((s, d) => s + d.latitude, 0) / withCoord.length;
        const lng = withCoord.reduce((s, d) => s + d.longitude, 0) / withCoord.length;
        this.setData({ latitude: lat, longitude: lng });
      }
    } catch (e) { /* 静默 */ }
  },

  // ---------- 构建设备字段数组 ----------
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

  // ---------- 生成 marker（不带 callout！） ----------
  _makeMarker(device, idx) {
    return {
      id: idx,
      deviceId: device.id,
      latitude: device.latitude,
      longitude: device.longitude,
      title: device.name,
      iconPath: '/static/marker-' + (device.status || 'ONLINE').toLowerCase() + '.png',
      width: 24, height: 32,
      // 不设 callout，全部去掉
    };
  },

  // ---------- marker 高亮（选中 marker 放大） ----------
  _highlightMarker(markers, selectedIdx) {
    return markers.map((m, i) => {
      if (i === selectedIdx) {
        return Object.assign({}, m, { width: 32, height: 42, zIndex: 99 });
      }
      return Object.assign({}, m, { width: 24, height: 32, zIndex: m.id });
    });
  },

  // ---------- 打开设备面板 ----------
  async _openPanel(device, markerIdx) {
    // 先关闭旧面板
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });

    // 高亮选中的 marker
    const currentMarkers = this.data.markers || [];
    if (markerIdx !== undefined && currentMarkers.length) {
      this.setData({ markers: this._highlightMarker(currentMarkers, markerIdx) });
    }

    // 移动地图中心到设备位置
    if (device.latitude && device.longitude) {
      this.setData({
        latitude: device.latitude,
        longitude: device.longitude,
        scale: 17,
      });
    }

    // 拉取完整设备信息
    try {
      const res = await app.request({ url: '/devices/' + device.id });
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      this.setData({
        selectedDevice: full,
        deviceFields: this._buildFields(full),
        showDevicePanel: true,
      });
    } catch (e) {
      device.statusText = STATUS_TEXT[device.status] || device.status;
      device.statusColor = STATUS_COLOR[device.status] || '#909399';
      this.setData({
        selectedDevice: device,
        deviceFields: this._buildFields(device),
        showDevicePanel: true,
      });
    }
  },

  // ---------- marker 点击（核心交互） ----------
  onMarkerTap(e) {
    const markerId = e.markerId;
    const marker = (this.data.markers || []).find(m => m.id === markerId);
    if (!marker) return;

    // 找到 marker 在数组中的索引
    const markerIdx = (this.data.markers || []).findIndex(m => m.id === markerId);

    // 在数据中找设备
    const device = (this._lastFilterDevices || []).find(d => d.id === marker.deviceId)
      || (this._lastAllDevices || []).find(d => d.id === marker.deviceId);
    if (!device) return;

    // 如果已选中同一个 marker → 详情页
    if (this._lastSelectedMarkerId === markerId && this.data.showDevicePanel) {
      wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + device.id });
      return;
    }

    // 否则 → 打开详细面板
    this._lastSelectedMarkerId = markerId;
    this._openPanel(device, markerIdx);
  },

  // ---------- 地图空白区域点击 → 关闭面板 ----------
  onMapTap() {
    if (this.data.showDevicePanel) {
      this._lastSelectedMarkerId = -1;
      // 恢复所有 marker 大小
      const markers = (this.data.markers || []).map(m => {
        return Object.assign({}, m, { width: 24, height: 32, zIndex: m.id });
      });
      this.setData({
        showDevicePanel: false,
        selectedDevice: null,
        deviceFields: [],
        markers: markers,
      });
    }
  },

  // ---------- 搜索 ----------
  onSearchInput(e) {
    const keyword = (e.detail.value || '').trim();
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false });
      return;
    }
    this.setData({
      showDevicePanel: false, selectedDevice: null, deviceFields: [],
      markers: [], filterStatus: '',
    });
    this._lastFilterDevices = [];
    this._lastSelectedMarkerId = -1;
    app.request({ url: '/devices/search', data: { keyword } }).then(res => {
      this.setData({ searchResults: res.data || [], showSearchResult: true });
    }).catch(() => {});
  },

  // ---------- 搜索结果点击 ----------
  onResultTap(e) {
    const device = e.currentTarget.dataset.device;
    if (!device) return;
    this.setData({ showSearchResult: false, searchKeyword: '', searchResults: [] });
    if (!device.latitude || !device.longitude) {
      wx.showToast({ title: '该设备无坐标', icon: 'none' });
      return;
    }
    // 只放一个 marker，直接打开面板
    const marker = this._makeMarker(device, 0);
    this._lastFilterDevices = [device];
    this._lastSelectedMarkerId = 0;
    this.setData({ markers: [marker] });
    this._openPanel(device, 0);
  },

  // ---------- 状态筛选 ----------
  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const next = this.data.filterStatus === status ? '' : status;
    this.setData({
      filterStatus: next, showDevicePanel: false, selectedDevice: null, deviceFields: [],
      markers: [], searchKeyword: '', searchResults: [], showSearchResult: false,
    });
    this._lastSelectedMarkerId = -1;

    if (!next) {
      this._lastFilterDevices = [];
      return;
    }

    this.setData({ loading: true });
    app.request({ url: '/devices/map', data: { status: next } }).then(res => {
      const devices = res.data || [];
      this._lastFilterDevices = devices;
      const ms = devices.filter(d => d.latitude && d.longitude).map((d, i) => this._makeMarker(d, i));
      this.setData({ markers: ms, loading: false });
      if (ms.length) {
        const lat = ms.reduce((s, m) => s + m.latitude, 0) / ms.length;
        const lng = ms.reduce((s, m) => s + m.longitude, 0) / ms.length;
        this.setData({ latitude: lat, longitude: lng });
      }
    }).catch(() => this.setData({ loading: false }));
  },

  // ---------- 面板按钮 ----------
  onClosePanel() {
    this._lastSelectedMarkerId = -1;
    const markers = (this.data.markers || []).map(m => {
      return Object.assign({}, m, { width: 24, height: 32, zIndex: m.id });
    });
    this.setData({
      showDevicePanel: false, selectedDevice: null, deviceFields: [], markers: markers,
    });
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

  // ---------- 定位 ----------
  onLocate() {
    wx.getLocation({
      type: 'gcj02',
      success: r => this.setData({ latitude: r.latitude, longitude: r.longitude, scale: 15 }),
      fail: () => wx.showToast({ title: '无法获取位置', icon: 'none' }),
    });
  },
});
