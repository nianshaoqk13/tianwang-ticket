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
  }

  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      editable: true,
      placeholderText: '请输入系统用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        const username = r.content;
        wx.showModal({
          title: '输入密码',
          editable: true,
          placeholderText: '请输入密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              if (!loginRes.code) { wx.showToast({ title: '微信授权失败', icon: 'none' }); return; }
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: username, password: r2.content },
              });
              wx.showToast({ title: '绑定成功！请重新登录', icon: 'success' });
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) { wx.showToast({ title: '绑定失败', icon: 'none' }); }
          },
        });
      },
    });
  },,
});
