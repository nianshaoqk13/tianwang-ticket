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
    // 每次进入：地图干干净净
    this._lastFilterDevices = [];
    this._lastAllDevices = [];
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

  // ---------- 统计（只取数字，不放标记） ----------
  async _loadStats() {
    try {
      const res = await app.request({ url: '/devices/map' });
      const list = res.data || [];
      const withCoord = list.filter(d => d.latitude && d.longitude);
      this._lastAllDevices = list;
      this.setData({
        onlineCount: list.filter(d => d.status === 'ONLINE').length,
        faultCount: list.filter(d => d.status === 'FAULT').length,
        offlineCount: list.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
      });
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

  // ---------- 根据设备对象生成一个 marker ----------
  _makeMarker(device, idx) {
    return {
      id: idx,
      deviceId: device.id,
      latitude: device.latitude,
      longitude: device.longitude,
      title: device.name,
      iconPath: '/static/marker-' + (device.status || 'ONLINE').toLowerCase() + '.png',
      width: 24, height: 32,
      callout: {
        content: device.name + '\n' + (device.code || ''),
        color: '#333', fontSize: 12, borderRadius: 10,
        bgColor: '#fff', padding: 10, display: 'BYCLICK', textAlign: 'left',
      },
    };
  },

  // ---------- 打开设备面板（统一入口，先清旧再显示） ----------
  async _openPanel(device) {
    // 第一步：立即关闭旧面板 + 清除旧标记
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], markers: [] });

    // 第二步：用搜索到的基本信息先创建临时标记
    if (device.latitude && device.longitude) {
      this.setData({
        markers: [this._makeMarker(device, 0)],
        latitude: device.latitude,
        longitude: device.longitude,
        scale: 17,
      });
    }

    // 第三步：拉取完整设备信息
    try {
      const res = await app.request({ url: '/devices/' + device.id });
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      const fields = this._buildFields(full);
      this.setData({
        selectedDevice: full,
        deviceFields: fields,
        showDevicePanel: true,
        markers: [this._makeMarker(full, 0)],
      });
    } catch (e) {
      // API失败也用已有数据打开面板
      device.statusText = STATUS_TEXT[device.status] || device.status;
      device.statusColor = STATUS_COLOR[device.status] || '#909399';
      this.setData({
        selectedDevice: device,
        deviceFields: this._buildFields(device),
        showDevicePanel: true,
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
    // 搜索时：关闭面板、清筛选标记、关闭筛选
    this.setData({
      showDevicePanel: false, selectedDevice: null, deviceFields: [],
      markers: [], filterStatus: '',
    });
    this._lastFilterDevices = [];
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
    this._openPanel(device);
  },

  // ---------- 地图 callout 点击 ----------
  onCalloutTap(e) {
    const marker = (this.data.markers || []).find(m => m.id === e.markerId);
    if (!marker) return;
    // 在筛选结果里找，或在历史数据里找
    const device = (this._lastFilterDevices || []).find(d => d.id === marker.deviceId)
      || (this._lastAllDevices || []).find(d => d.id === marker.deviceId);
    if (!device) return;
    this._openPanel(device);
  },

  // ---------- 状态筛选 ----------
  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const next = this.data.filterStatus === status ? '' : status;
    // 先关面板、清搜索
    this.setData({
      filterStatus: next, showDevicePanel: false, selectedDevice: null, deviceFields: [],
      markers: [], searchKeyword: '', searchResults: [], showSearchResult: false,
    });

    if (!next) {
      // 取消筛选 → 地图清空
      this._lastFilterDevices = [];
      return;
    }

    // 加载筛选后的设备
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
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [], markers: [] });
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
