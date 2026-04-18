// pages/profile/profile.js
const app = getApp();

Page({
  data: {
    userInfo: null,
  },

  onShow() {
    this.setData({ userInfo: app.globalData.userInfo });
  },

  // 登出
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

  // 拨打电话
  callPhone() {
    wx.makePhoneCall({ phoneNumber: '400-123-4567' });
  },

  goMyTickets() {
    wx.switchTab({ url: '/pages/ticket-list/ticket-list' });
  },

  goMyDevices() {
    wx.switchTab({ url: '/pages/device-list/device-list' });
  },
});
