// pages/map/map.js
const app = getApp();

Page({
  data: {
    devices: [],
    filteredDevices: [],
    searchKeyword: '',
    filterStatus: '',
    loading: false,
    // 地图中心（北京）
    latitude: 39.912,
    longitude: 116.390,
    scale: 13,
    markers: [],
    // 搜索联想
    searchResults: [],
    showSearchResult: false,
    // 统计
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

  // 加载设备数据
  async loadDevices() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/devices/map' });
      let devices = res.data;

      // 筛选状态
      if (this.data.filterStatus) {
        devices = devices.filter(d => d.status === this.data.filterStatus);
      }

      // 生成地图标记
      const markers = devices
        .filter(d => d.latitude && d.longitude)
        .map((d, i) => ({
          id: i,
          deviceId: d.id,
          latitude: d.latitude,
          longitude: d.longitude,
          title: d.name,
          iconPath: this.getMarkerIcon(d.status),
          width: 24,
          height: 24,
          callout: {
            content: `${d.name}\n${d.code}\n${this.statusText(d.status)}`,
            color: '#333',
            fontSize: 12,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#eee',
            bgColor: '#fff',
            padding: 8,
            display: 'BYCLICK',
          },
        }));

      this.setData({
        devices,
        markers,
        onlineCount: devices.filter(d => d.status === 'ONLINE').length,
        faultCount: devices.filter(d => d.status === 'FAULT').length,
        offlineCount: devices.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
      });

      // 自动调整视野到所有设备
      if (markers.length > 0) {
        const avgLat = markers.reduce((s, m) => s + m.latitude, 0) / markers.length;
        const avgLng = markers.reduce((s, m) => s + m.longitude, 0) / markers.length;
        this.setData({ latitude: avgLat, longitude: avgLng });
      }
    } catch (err) {
      // handled
    } finally {
      this.setData({ loading: false });
    }
  },

  // 状态对应的标记颜色（使用本地图片或通过 map 的自定义图标）
  getMarkerIcon(status) {
    // 使用简单的彩色圆形图片，实际项目中替换为真实图标
    const colors = {
      ONLINE: '/static/marker-green.png',
      OFFLINE: '/static/marker-gray.png',
      FAULT: '/static/marker-red.png',
      MAINTENANCE: '/static/marker-orange.png',
    };
    return colors[status] || '/static/marker-blue.png';
  },

  statusText(s) {
    return { ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中' }[s] || s;
  },

  // 搜索输入
  async onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });

    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false });
      return;
    }

    // 联想搜索
    try {
      const res = await app.request({ url: '/devices/search', data: { keyword } });
      this.setData({ searchResults: res.data, showSearchResult: true });
    } catch (err) {
      // handled
    }
  },

  // 点击搜索结果定位
  onResultTap(e) {
    const device = e.currentTarget.dataset.device;
    this.setData({
      latitude: device.latitude,
      longitude: device.longitude,
      scale: 17,
      searchKeyword: '',
      searchResults: [],
      showSearchResult: false,
    });
  },

  // 状态筛选
  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const filterStatus = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus });
    this.loadDevices();
  },

  // 点击地图标记
  onCalloutTap(e) {
    const markerId = e.markerId;
    const marker = this.data.markers.find(m => m.id === markerId);
    if (marker) {
      const device = this.data.devices.find(d => d.id === marker.deviceId);
      if (device) {
        wx.showModal({
          title: device.name,
          content: `编号: ${device.code}\n类型: ${device.type}\n位置: ${device.location}\n状态: ${this.statusText(device.status)}`,
          confirmText: '查看工单',
          success: (res) => {
            if (res.confirm) {
              wx.navigateTo({ url: `/pages/ticket-list/ticket-list?deviceId=${device.id}` });
            }
          },
        });
      }
    }
  },

  // 定位到当前位置
  onLocate() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({ latitude: res.latitude, longitude: res.longitude, scale: 15 });
      },
      fail: () => {
        wx.showToast({ title: '无法获取位置', icon: 'none' });
      },
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadDevices().then(() => wx.stopPullDownRefresh());
  },
});
