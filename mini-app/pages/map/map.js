// pages/map/map.js
const app = getApp();

// 状态对应颜色
const STATUS_COLOR = {
  ONLINE: '#67c23a',
  OFFLINE: '#909399',
  FAULT: '#f56c6c',
  MAINTENANCE: '#e6a23c',
  DECOMMISSIONED: '#909399',
};

const STATUS_TEXT = {
  ONLINE: '在线', OFFLINE: '离线', FAULT: '故障',
  MAINTENANCE: '维护中', DECOMMISSIONED: '已停用',
};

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
    // 搜索选中的设备详情
    selectedDevice: null,
    showDevicePanel: false,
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
      const reqData = {};
      if (this.data.filterStatus) reqData.status = this.data.filterStatus;
      const res = await app.request({ url: '/devices/map', data: reqData });
      const devices = res.data;

      const markers = devices
        .filter(d => d.latitude && d.longitude)
        .map((d, i) => {
          const color = STATUS_COLOR[d.status] || '#909399';
          // 构建详细 callout 内容
          let lines = [d.name, '编号: ' + d.code, '状态: ' + (STATUS_TEXT[d.status] || d.status)];
          if (d.type) lines.push('类型: ' + d.type);
          if (d.location) lines.push('位置: ' + d.location);
          if (d.ipAddress) lines.push('IP: ' + d.ipAddress);
          if (d.manufacturer) lines.push('品牌: ' + d.manufacturer);
          if (d.model) lines.push('型号: ' + d.model);
          if (d.powerType) lines.push('搭电: ' + d.powerType);
          if (d.cableMeters) lines.push('放线: ' + d.cableMeters + 'm');
          if (d.poleInstalled) lines.push('立杆: 已立杆');

          return {
            id: i,
            deviceId: d.id,
            latitude: d.latitude,
            longitude: d.longitude,
            title: d.name,
            iconPath: '/static/marker-' + (d.status || 'ONLINE').toLowerCase() + '.png',
            width: 24,
            height: 32,
            callout: {
              content: lines.join('\n'),
              color: '#333',
              fontSize: 12,
              borderRadius: 10,
              bgColor: '#fff',
              padding: 10,
              display: 'BYCLICK',
              textAlign: 'left',
            },
            // 存储颜色用于标注点
            _statusColor: color,
          };
        });

      // 全量数据用于计数（不论当前筛选）
      this.setData({ markers, filteredDevices: devices });

      // 如果有筛选，额外请求全量算计数
      if (this.data.filterStatus) {
        try {
          const allRes = await app.request({ url: '/devices/map' });
          const all = allRes.data;
          this.setData({
            devices: all,
            onlineCount: all.filter(d => d.status === 'ONLINE').length,
            faultCount: all.filter(d => d.status === 'FAULT').length,
            offlineCount: all.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
          });
        } catch(e) {}
      } else {
        this.setData({
          devices,
          onlineCount: devices.filter(d => d.status === 'ONLINE').length,
          faultCount: devices.filter(d => d.status === 'FAULT').length,
          offlineCount: devices.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
        });
      }

      if (markers.length > 0) {
        const avgLat = markers.reduce((s, m) => s + m.latitude, 0) / markers.length;
        const avgLng = markers.reduce((s, m) => s + m.longitude, 0) / markers.length;
        this.setData({ latitude: avgLat, longitude: avgLng });
      }
    } catch (err) {
      console.error('loadDevices error:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  statusText(s) {
    return STATUS_TEXT[s] || s;
  },

  // 搜索
  async onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false, showDevicePanel: false, selectedDevice: null });
      return;
    }
    try {
      const res = await app.request({ url: '/devices/search', data: { keyword } });
      this.setData({ searchResults: res.data, showSearchResult: true, showDevicePanel: false });
    } catch (err) {}
  },

  // 搜索结果点击 → 跳转地图位置 + 显示设备详情面板
  async onResultTap(e) {
    const device = e.currentTarget.dataset.device;
    if (!device.longitude || !device.latitude) {
      wx.showToast({ title: '该设备无坐标信息', icon: 'none' });
      return;
    }
    // 获取完整设备信息
    try {
      const res = await app.request({ url: '/devices/' + device.id });
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      this.setData({
        selectedDevice: full,
        showDevicePanel: true,
        showSearchResult: false,
        searchKeyword: '',
        latitude: device.latitude,
        longitude: device.longitude,
        scale: 17,
      });
    } catch(err) {
      this.setData({
        latitude: device.latitude,
        longitude: device.longitude,
        scale: 17,
        showSearchResult: false,
        searchKeyword: '',
      });
    }
  },

  // 关闭设备面板
  onClosePanel() {
    this.setData({ showDevicePanel: false, selectedDevice: null });
  },

  // 设备面板 → 查看详情
  onPanelDetail() {
    if (this.data.selectedDevice) {
      wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + this.data.selectedDevice.id });
    }
  },

  // 设备面板 → 创建工单
  onPanelTicket() {
    if (this.data.selectedDevice) {
      wx.navigateTo({
        url: '/pages/ticket-create/ticket-create?deviceId=' + this.data.selectedDevice.id + '&deviceName=' + this.data.selectedDevice.name,
      });
    }
  },

  // 导航到设备位置
  onNavigate(e) {
    let lat, lng, name;
    if (e && e.currentTarget && e.currentTarget.dataset) {
      lat = e.currentTarget.dataset.lat;
      lng = e.currentTarget.dataset.lng;
      name = e.currentTarget.dataset.name || '设备位置';
    } else if (this.data.selectedDevice) {
      lat = this.data.selectedDevice.latitude;
      lng = this.data.selectedDevice.longitude;
      name = this.data.selectedDevice.name;
    }
    if (!lat || !lng) return;
    wx.openLocation({
      latitude: Number(lat),
      longitude: Number(lng),
      name: name,
      scale: 18,
    });
  },

  // 筛选状态
  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const filterStatus = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus, showDevicePanel: false, selectedDevice: null });
    this.loadDevices();
  },

  // 点击 callout
  onCalloutTap(e) {
    const markerId = e.markerId;
    const marker = this.data.markers.find(m => m.id === markerId);
    if (marker) {
      const device = this.data.filteredDevices.find(d => d.id === marker.deviceId) ||
                     this.data.devices.find(d => d.id === marker.deviceId);
      if (device) {
        wx.showActionSheet({
          itemList: ['查看详情', '导航到这里', '创建工单'],
          success: (res) => {
            if (res.tapIndex === 0) {
              wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + device.id });
            } else if (res.tapIndex === 1) {
              wx.openLocation({
                latitude: Number(device.latitude),
                longitude: Number(device.longitude),
                name: device.name,
                scale: 18,
              });
            } else if (res.tapIndex === 2) {
              wx.navigateTo({
                url: '/pages/ticket-create/ticket-create?deviceId=' + device.id + '&deviceName=' + device.name,
              });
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
