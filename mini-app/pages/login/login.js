// pages/login/login.js
const app = getApp();

Page({
  data: {
    username: '',
    password: '',
    loading: false,
    showPassword: false,
    // 绑定弹窗
    showBindModal: false,
    bindUsername: '',
    bindPassword: '',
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
      wx.showToast({ title: '登录成功', icon: 'success' });
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 500);
    } catch (err) {
      console.error('登录失败:', err);
      // app.request already shows toast for non-0 code
    } finally { this.setData({ loading: false }); }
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

      app.globalData.token = res.data.token;
      app.globalData.userInfo = res.data.user;
      wx.setStorageSync('token', res.data.token);
      wx.setStorageSync('userInfo', res.data.user);

      if (res.data.isNewUser || (res.data.user.username && res.data.user.username.startsWith('wx_'))) {
        // 临时账号，提示绑定
        wx.showModal({
          title: '微信登录成功',
          content: '当前为微信临时账号，建议绑定已有系统账号以便管理。是否现在绑定？',
          confirmText: '去绑定',
          cancelText: '稍后再说',
          success: (r) => {
            if (r.confirm) {
              this.setData({ showBindModal: true, bindUsername: '', bindPassword: '' });
            } else {
              wx.switchTab({ url: '/pages/index/index' });
            }
          },
        });
      } else {
        wx.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 500);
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
      // 重新获取微信 code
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
      // 绑定成功，更新 token 和用户信息
      const newUser = res.data.user;
      app.globalData.token = res.data.token;
      app.globalData.userInfo = newUser;
      wx.setStorageSync('token', res.data.token);
      wx.setStorageSync('userInfo', newUser);
      this.setData({ showBindModal: false });
      wx.showToast({ title: '绑定成功: ' + newUser.realName, icon: 'success', duration: 2000 });
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1000);
    } catch (err) {
      console.error('绑定失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  cancelBind() {
    this.setData({ showBindModal: false });
    wx.switchTab({ url: '/pages/index/index' });
  },

  togglePassword() { this.setData({ showPassword: !this.data.showPassword }); },
  onModalTap() {},
});
