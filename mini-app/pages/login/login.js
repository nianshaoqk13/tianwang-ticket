// pages/login/login.js
const app = getApp();

Page({
  data: {
    username: '',
    password: '',
    loading: false,
    showPassword: false,
    // 绑定微信
    showBindModal: false,
    bindUsername: '',
    bindPassword: '',
    wxCode: '',
  },

  onShow() {
    if (app.globalData.token) {
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 50);
    }
  },

  onUsernameInput(e) { this.setData({ username: e.detail.value }); },
  onPasswordInput(e) { this.setData({ password: e.detail.value }); },
  onBindUsernameInput(e) { this.setData({ bindUsername: e.detail.value }); },
  onBindPasswordInput(e) { this.setData({ bindPassword: e.detail.value }); },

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
    } catch (err) {} finally { this.setData({ loading: false }); }
  },

  // 微信快捷登录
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

      if (res.data.needsBinding) {
        // 未绑定，弹出绑定对话框
        this.setData({
          showBindModal: true,
          wxCode: loginRes.code,
          loading: false,
    showPassword: false,
        });
        return;
      }

      // 已绑定，直接登录
      app.globalData.token = res.data.token;
      app.globalData.userInfo = res.data.user;
      wx.setStorageSync('token', res.data.token);
      wx.setStorageSync('userInfo', res.data.user);

      if (res.data.isWxAccount) {
        // wx_ 自动创建的账号，提示绑定
        wx.showModal({
          title: '绑定系统账号',
          content: '当前使用微信临时账号，是否绑定到正式系统账号？',
          confirmText: '去绑定',
          success: (r) => {
            if (r.confirm) {
              this.setData({ showBindModal: true, wxCode: loginRes.code });
            } else {
              wx.switchTab({ url: '/pages/index/index' });
            }
          },
        });
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    } catch (err) {
      // error handled by request
    } finally { this.setData({ loading: false }); }
  },

  // 确认绑定
  async handleBind() {
    const { bindUsername, bindPassword } = this.data;
    if (!bindUsername || !bindPassword) {
      wx.showToast({ title: '请输入系统账号密码', icon: 'none' });
      return;
    }
    this.setData({ loading: true });
    try {
      // 重新获取微信 code（之前的可能已过期）
      const loginRes = await wx.login();
      if (!loginRes.code) {
        wx.showToast({ title: '微信授权失败', icon: 'none' });
        this.setData({ loading: false });
        return;
      }
      const res = await app.request({
        url: '/auth/bind-wx',
        method: 'POST',
        data: { code: loginRes.code, username: bindUsername, password: bindPassword },
      });
      app.globalData.token = res.data.token;
      app.globalData.userInfo = res.data.user;
      wx.setStorageSync('token', res.data.token);
      wx.setStorageSync('userInfo', res.data.user);
      wx.showToast({ title: '绑定成功', icon: 'success' });
      wx.switchTab({ url: '/pages/index/index' });
    } catch (err) {} finally {
      this.setData({ loading: false, showBindModal: false });
    }
  },

  togglePassword() { this.setData({ showPassword: !this.data.showPassword }); },

  onModalTap() { /* 阻止冒泡到 mask */ },

  cancelBind() {
    this.setData({ showBindModal: false });
  },
});
