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

// 字段映射：API字段名 → 显示标签（动态生成面板用）
const FIELD_LABELS = {
  code: '编号',
  type: '类型',
  location: '位置',
  address: '地址',
  status: '状态',
  ipAddress: 'IP地址',
  macAddress: 'MAC地址',
  manufacturer: '品牌',
  model: '型号',
  serialNumber: '序列号',
  cableMeters: '放线(米)',
  powerType: '搭电',
  meterNo: '表号',
  contactName: '联系人',
  contactPhone: '联系方式',
  contactPerson: '联系人',
  contactPhone2: '备用电话',
  poleInstalled: '立杆',
  remark: '备注',
  installDate: '安装日期',
  lastCheckAt: '最近巡检',
  categoryName: '设备分类',
  networkType: '网络类型',
  resolution: '分辨率',
  channelNo: '通道号',
  dvrName: '录像机',
  dvrIp: '录像机IP',
  ptzType: '云台类型',
  nightVision: '夜视',
  storageDays: '存储天数',
  supplier: '供应商',
  warrantyExpiry: '保修到期',
  buildingName: '所在建筑',
  floorLevel: '楼层',
  cameraAngle: '摄像头角度',
  coverageArea: '覆盖范围',
  installationType: '安装方式',
  altitude: '海拔(米)',
  region: '区域',
  project: '项目',
};

// 不需要显示的字段
const SKIP_FIELDS = new Set(['id', 'name', 'longitude', 'latitude', 'createdAt', 'updatedAt', 'statusColor', 'statusText', 'categoryId', 'category', 'tickets', '_count']);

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
    // 动态字段列表
    deviceFields: [],
  },

  onShow() {
    if (!app.globalData.token) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    // 每次进入页面都重置显示状态，地图保持干净
    this.setData({
      markers: [],
      filteredDevices: [],
      showDevicePanel: false,
      selectedDevice: null,
      deviceFields: [],
      filterStatus: '',
      searchKeyword: '',
      searchResults: [],
      showSearchResult: false,
    });
    // 只加载统计数据（不显示标记）
    this.loadStats();
  },

  // 只加载统计数据（不显示标记）
  async loadStats() {
    try {
      const res = await app.request({ url: '/devices/map' });
      const devices = res.data;
      this.setData({
        devices,
        onlineCount: devices.filter(d => d.status === 'ONLINE').length,
        faultCount: devices.filter(d => d.status === 'FAULT').length,
        offlineCount: devices.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length,
      });
      // 定位到设备中心
      const withCoord = devices.filter(d => d.latitude && d.longitude);
      if (withCoord.length > 0) {
        const avgLat = withCoord.reduce((s, d) => s + d.latitude, 0) / withCoord.length;
        const avgLng = withCoord.reduce((s, d) => s + d.longitude, 0) / withCoord.length;
        this.setData({ latitude: avgLat, longitude: avgLng, scale: 13 });
      }
    } catch(e) {}
  },

  // 根据设备详情动态生成字段列表（展示所有非空字段）
  buildDeviceFields(device) {
    const fields = [];
    for (const key of Object.keys(device)) {
      if (SKIP_FIELDS.has(key)) continue;
      let label = FIELD_LABELS[key];
      let value = device[key];
      if (value === null || value === undefined || value === '') continue;

      // 不在 FIELD_LABELS 中的字段，用 camelCase 转中文
      if (!label) {
        // 跳过对象/数组类型字段
        if (typeof value === 'object') continue;
        label = key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
      }

      // 特殊格式化
      if (key === 'status') {
        value = STATUS_TEXT[value] || value;
      } else if (key === 'poleInstalled') {
        value = value ? '已立杆' : '未立杆';
      } else if (key === 'installDate' || key === 'lastCheckAt' || key === 'warrantyExpiry') {
        value = value ? value.split('T')[0] : '';
      } else if (key === 'powerType') {
        const ptMap = { open_meter: '开表', negotiate: '协商用电', other: '其他' };
        value = ptMap[value] || value;
      } else if (key === 'cableMeters' || key === 'altitude') {
        value = value + 'm';
      } else if (key === 'categoryName' && device.category) {
        value = device.category.name || device.category.region + ' - ' + (device.category.project || '');
      }

      if (!value && value !== 0) continue;

      fields.push({
        key,
        label,
        value: String(value),
        isStatus: key === 'status',
      });
    }
    return fields;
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
        .map((d, i) => ({
          id: i,
          deviceId: d.id,
          latitude: d.latitude,
          longitude: d.longitude,
          title: d.name,
          iconPath: '/static/marker-' + (d.status || 'ONLINE').toLowerCase() + '.png',
          width: 24,
          height: 32,
          callout: {
            content: d.name + '\n' + d.code,
            color: '#333',
            fontSize: 12,
            borderRadius: 10,
            bgColor: '#fff',
            padding: 10,
            display: 'BYCLICK',
            textAlign: 'left',
          },
        }));

      // 只有筛选时才显示标记，否则清空
      if (this.data.filterStatus) {
        this.setData({ markers, filteredDevices: devices });
      } else {
        this.setData({ markers: [], filteredDevices: devices });
      }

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

  // 搜索
  async onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    if (!keyword) {
      this.setData({ searchResults: [], showSearchResult: false, showDevicePanel: false, selectedDevice: null, deviceFields: [] });
      return;
    }
    try {
      const res = await app.request({ url: '/devices/search', data: { keyword } });
      this.setData({ searchResults: res.data, showSearchResult: true, showDevicePanel: false });
    } catch (err) {}
  },

  // 搜索结果点击 → 跳转地图位置 + 获取完整设备详情
  async onResultTap(e) {
    const device = e.currentTarget.dataset.device;
    if (!device.longitude || !device.latitude) {
      wx.showToast({ title: '该设备无坐标信息', icon: 'none' });
      return;
    }
    // 先关闭旧面板和旧标记，避免叠加
    this.setData({
      showDevicePanel: false,
      selectedDevice: null,
      deviceFields: [],
      markers: [],
    });
    try {
      const res = await app.request({ url: '/devices/' + device.id });
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      const deviceFields = this.buildDeviceFields(full);
      // 只显示选中设备的标记
      const singleMarker = {
        id: 0,
        deviceId: full.id,
        latitude: device.latitude,
        longitude: device.longitude,
        title: full.name,
        iconPath: '/static/marker-' + (full.status || 'ONLINE').toLowerCase() + '.png',
        width: 24,
        height: 32,
        callout: {
          content: full.name + '\n' + full.code,
          color: '#333',
          fontSize: 12,
          borderRadius: 10,
          bgColor: '#fff',
          padding: 10,
          display: 'ALWAYS',
          textAlign: 'left',
        },
      };
      this.setData({
        selectedDevice: full,
        deviceFields,
        showDevicePanel: true,
        showSearchResult: false,
        searchKeyword: '',
        markers: [singleMarker],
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
    this.setData({ showDevicePanel: false, selectedDevice: null, deviceFields: [] });
  },

  // 设备面板 → 编辑设备
  onPanelEdit() {
    if (this.data.selectedDevice) {
      wx.navigateTo({ url: '/pages/device-edit/device-edit?id=' + this.data.selectedDevice.id });
    }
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
    this.setData({ filterStatus, showDevicePanel: false, selectedDevice: null, deviceFields: [] });
    if (filterStatus) {
      // 选了筛选 → 加载并显示标记
      this.loadDevices();
    } else {
      // 取消筛选 → 清空标记
      this.setData({ markers: [] });
    }
  },

  // 点击 callout → 获取完整设备详情并显示面板
  async onCalloutTap(e) {
    const markerId = e.markerId;
    const marker = this.data.markers.find(m => m.id === markerId);
    if (!marker) return;
    const device = this.data.filteredDevices.find(d => d.id === marker.deviceId) ||
                   this.data.devices.find(d => d.id === marker.deviceId);
    if (!device) return;

    // 先关闭旧面板，避免叠加
    this.setData({
      showDevicePanel: false,
      selectedDevice: null,
      deviceFields: [],
    });
    try {
      const res = await app.request({ url: '/devices/' + device.id });
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      const deviceFields = this.buildDeviceFields(full);
      this.setData({
        selectedDevice: full,
        deviceFields,
        showDevicePanel: true,
        showSearchResult: false,
        latitude: device.latitude,
        longitude: device.longitude,
        scale: 17,
      });
    } catch(err) {
      // fallback: show action sheet
      wx.showActionSheet({
        itemList: ['查看详情', '导航到这里', '创建工单'],
        success: (res) => {
          if (res.tapIndex === 0) {
            wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + device.id });
          } else if (res.tapIndex === 1) {
            wx.openLocation({ latitude: Number(device.latitude), longitude: Number(device.longitude), name: device.name, scale: 18 });
          } else if (res.tapIndex === 2) {
            wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + device.id + '&deviceName=' + device.name });
          }
        },
      });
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
