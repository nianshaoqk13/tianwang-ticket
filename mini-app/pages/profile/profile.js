// pages/profile/profile.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    myStats: { assigned: 0, completed: 0, pending: 0 },
  },

  onShow() {
    this.setData({ userInfo: app.globalData.userInfo 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
    this.loadMyStats();
  },

  async loadMyStats() {
    try {
      const res = await app.request({ url: '/tickets', data: { pageSize: 1 } 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
      // Just show total from the ticket list response
      const total = res.data.total || 0;
      this.setData({ 'myStats.assigned': total 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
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
          wx.redirectTo({ url: '/pages/login/login' 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
        }
      },
    
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
  },

  callPhone() {
    wx.makePhoneCall({ phoneNumber: '400-123-4567' 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
  },

  goMyTickets() {
    wx.switchTab({ url: '/pages/ticket-list/ticket-list' 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
  },

  goInventory() {
    wx.navigateTo({ url: '/pages/inventory-list/inventory-list' 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
  },

  goMyDevices() {
    wx.switchTab({ url: '/pages/device-list/device-list' 
  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
  },

  // 绑定微信到系统账号
  bindWxAccount() {
    wx.showModal({
      title: '绑定系统账号',
      content: '输入系统用户名和密码，将微信绑定到正式账号',
      editable: true,
      placeholderText: '用户名',
      success: (r) => {
        if (!r.confirm || !r.content) return;
        wx.showModal({
          title: '输入密码',
          content: '',
          editable: true,
          placeholderText: '密码',
          success: async (r2) => {
            if (!r2.confirm) return;
            try {
              const loginRes = await wx.login();
              await app.request({
                url: '/auth/bind-wx',
                method: 'POST',
                data: { code: loginRes.code, username: r.content, password: r2.content },
              });
              wx.showToast({ title: '绑定成功，请重新登录', icon: 'success' });
              // Clear and re-login
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              app.globalData.token = '';
              app.globalData.userInfo = null;
              setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 1500);
            } catch(e) {}
          },
        });
      },
    });
  },
});
