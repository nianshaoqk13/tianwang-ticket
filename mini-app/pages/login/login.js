// pages/login/login.js
const app = getApp();

Page({
  data: {
    username: '',
    password: '',
    loading: false,
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  // 账号密码登录
  async handleLogin() {
    const { username, password } = this.data;
    if (!username || !password) {
      wx.showToast({ title: '请输入用户名和密码', icon: 'none' });
      return;
    }

    this.setData({ loading: true });
    try {
      const res = await app.request({
        url: '/auth/login',
        method: 'POST',
        data: { username, password },
      });

      app.globalData.token = res.data.token;
      app.globalData.userInfo = res.data.user;
      wx.setStorageSync('token', res.data.token);
      wx.setStorageSync('userInfo', res.data.user);

      wx.switchTab({ url: '/pages/index/index' });
    } catch (err) {
      // 错误已在 request 中处理
    } finally {
      this.setData({ loading: false });
    }
  },

  // 微信登录
  async handleWxLogin() {
    this.setData({ loading: true });
    try {
      const loginRes = await wx.login();
      if (!loginRes.code) {
        wx.showToast({ title: '微信登录失败', icon: 'none' });
        return;
      }

      const res = await app.request({
        url: '/auth/wx-login',
        method: 'POST',
        data: { code: loginRes.code },
      });

      app.globalData.token = res.data.token;
      app.globalData.userInfo = res.data.user;
      wx.setStorageSync('token', res.data.token);
      wx.setStorageSync('userInfo', res.data.user);

      wx.switchTab({ url: '/pages/index/index' });
    } catch (err) {
      // 错误已在 request 中处理
    } finally {
      this.setData({ loading: false });
    }
  },
});
