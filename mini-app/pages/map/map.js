// pages/map/map.js
const app = getApp();

Page({
  data: {
    devices: [],
    filteredDevices: [],
    searchKeyword: '',
    filterStatus: '',
    loading: false,
    latitude: 39.912,
    longitude: 116.390,
    scale: 13,
    markers: [],
    searchResults: [],
    showSearchResult: false,
    onlineCount: 0,
    faultCount: 0,
    offlineCount: 0,
  },

  onShow() {
    if (!app.globalData.token) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this.loadDevices();
  },

  async loadDevices() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/devices/map' });
      let devices = res.data;

      if (this.data.filterStatus) {
        devices = devices.filter(d => d.status === this.data.filterStatus);
      }

      const statusColor = { ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c', MAINTENANCE: '#e6a23c' };

      const markers = devices
        .filter(d => d.latitude && d.longitude)
        .map((d, i) => ({
          id: i,
          deviceId: d.id,
          latitude: d.latitude,
          longitude: d.longitude,
          title: d.name,
          iconPath: '/static/marker.png',
          width: 20,
          height: 28,
          callout: {
            content: d.name + '\n' + d.code + '\n' + this.statusText(d.status),
            color: '#333',
            fontSize: 12,
            borderRadius: 8,
            bgColor: '#fff',
            padding: 8,
            display: 'BYCLICK',
          },
        }));

      // 保存全部设备用于计数，过滤后的用于地图标记
      const allDevices = res.data;
      this.setData({
        devices: allDevices,
        filteredDevices: devices,
        markers,
        onlineCount: allDevices.filter(d => d.status === 'ONLINE').length,
        faultCount: allDevices.filter(d => d.status === 'FAULT').length,
        offlineCount: allDevices.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
      });

      if (markers.length > 0) {
        const avgLat = markers.reduce((s, m) => s + m.latitude, 0) / markers.length;
        const avgLng = markers.reduce((s, m) => s + m.longitude, 0) / markers.length;
        this.setData({ latitude: avgLat, longitude: avgLng });
      }
    } catch (err) {
    } finally {
      this.setData({ loading: false });
    }
  },

  statusText(s) {
    return { ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中' }[s] || s;
  },

  async onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    if (!keyword) { this.setData({ searchResults: [], showSearchResult: false }); return; }
    try {
      const res = await app.request({ url: '/devices/search', data: { keyword } });
      this.setData({ searchResults: res.data, showSearchResult: true });
    } catch (err) {}
  },

  onResultTap(e) {
    const device = e.currentTarget.dataset.device;
    this.setData({
      latitude: device.latitude, longitude: device.longitude, scale: 17,
      searchKeyword: '', searchResults: [], showSearchResult: false,
    });
  },

  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const filterStatus = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus });
    this.loadDevices();
  },

    onCalloutTap(e) {
    const markerId = e.markerId;
    const marker = this.data.markers.find(m => m.id === markerId);
    if (marker) {
      const device = this.data.devices.find(d => d.id === marker.deviceId);
      if (device) {
        wx.showActionSheet({
          itemList: ['查看详情', '创建工单'],
          success: (res) => {
            if (res.tapIndex === 0) {
              wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + device.id });
            } else if (res.tapIndex === 1) {
              wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + device.id + '&deviceName=' + device.name });
            }
          },
        });
      }
    }
  },

  onLocate() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => { this.setData({ latitude: res.latitude, longitude: res.longitude, scale: 15 }); },
      fail: () => { wx.showToast({ title: '无法获取位置', icon: 'none' }); },
    });
  },

  onPullDownRefresh() {
    this.loadDevices().then(() => wx.stopPullDownRefresh());
  },
});
