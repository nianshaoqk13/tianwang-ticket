const app = getApp();
const statusMap = { ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中', DECOMMISSIONED: '已停用' };
Page({
  data: { device: null, loading: false },
  onLoad(options) { if (options.id) { this.deviceId = options.id; this.loadDetail(); } },
  onShow() { if (this.deviceId) this.loadDetail(); },
  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/devices/' + this.deviceId });
      const d = res.data;
      d.statusText = statusMap[d.status] || d.status;
      d.powerTypeText = { open_meter: '开表', negotiate: '协商用电', other: '其他' }[d.powerType] || d.powerType || '-';
      d.categoryName = d.category ? d.category.name : '-';
      this.setData({ device: d });
    } catch(e) {} finally { this.setData({ loading: false }); }
  },
  goMap() {
    if (!this.data.device.latitude) { wx.showToast({ title: '无坐标', icon: 'none' }); return; }
    wx.openLocation({ latitude: this.data.device.latitude, longitude: this.data.device.longitude, name: this.data.device.name, address: this.data.device.location || '', scale: 18 });
  },
  createTicket() {
    wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + this.deviceId + '&deviceName=' + this.data.device.name });
  },
});
