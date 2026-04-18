// pages/profile/profile.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    myStats: { assigned: 0, completed: 0, pending: 0 },
  },

  onShow() {
    this.setData({ userInfo: app.globalData.userInfo });
    this.loadMyStats();
  },

  async loadMyStats() {
    try {
      const res = await app.request({ url: '/tickets', data: { pageSize: 1 } });
      // Just show total from the ticket list response
      const total = res.data.total || 0;
      this.setData({ 'myStats.assigned': total });
    } catch(e) {}
  },

  handleLogout() {
    wx.showModal({
      title: '确认退出？',
      success: (res) => {
        if (res.confirm) {
          app.globalData.token = '';
          app.globalData.userInfo = null;
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
          wx.redirectTo({ url: '/pages/login/login' });
        }
      },
    });
  },

  callPhone() {
    wx.makePhoneCall({ phoneNumber: '400-123-4567' });
  },

  goMyTickets() {
    wx.switchTab({ url: '/pages/ticket-list/ticket-list' });
  },

  goInventory() {
    wx.navigateTo({ url: '/pages/inventory-list/inventory-list' });
  },

  goMyDevices() {
    wx.switchTab({ url: '/pages/device-list/device-list' });
  },
});
