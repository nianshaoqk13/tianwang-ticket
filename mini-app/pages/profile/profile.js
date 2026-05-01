// pages/profile/profile.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    bindUsername: '',
    bindPassword: '',
    showBindModal: false,
    myStats: { pending: 0, inProgress: 0, pendingReview: 0, total: 0 },
    userPermissions: {},
    loading: false,
  },

  async _loadMyStats() {
    try {
      const res = await app.request({ url: '/dashboard/stats' });
      if (res.data) {
        this.setData({
          myStats: {
            pending: res.data.tickets.pending || 0,
            inProgress: res.data.tickets.inProgress || 0,
            pendingReview: res.data.tickets.pendingReview || 0,
            total: res.data.tickets.total || 0,
          }
        });
      }
    } catch (err) { console.error('_loadMyStats error:', err); }
  },

  onShow() {
    this.loadPermissions();
    this.setData({ userInfo: app.globalData.userInfo });
    this._loadMyStats();
    this.loadMyStats();
  },

  async loadMyStats() {
    try {
      const res = await app.request({ url: '/tickets', data: { pageSize: 1 } });
      const total = res.data.total || 0;
      this.setData({ 'myStats.assigned': total });
    } catch(e) { console.error('loadMyStats error:', e); }
    try {
      const dashRes = await app.request({ url: '/dashboard/stats' });
      if (dashRes.data && dashRes.data.tickets) {
        this.setData({
          'myStats.pending': dashRes.data.tickets.pending || 0,
          'myStats.inProgress': dashRes.data.tickets.inProgress || 0,
        });
      }
    } catch(e) { console.error('Error:', e); }
  },

  onLogout() {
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

  goToTicketList() {
    wx.switchTab({ url: '/pages/ticket-list/ticket-list' });
  },

  goCheck() {
    wx.navigateTo({ url: '/pages/inventory-check/inventory-check' });
  },

  goToMyStock() {
    wx.navigateTo({ url: '/pages/my-stock/my-stock' });
  },

  goApprove() {
    wx.navigateTo({ url: '/pages/req-approve/req-approve' });
  },

  goTransferApprove() {
    wx.navigateTo({ url: '/pages/transfer-approve/transfer-approve' });
  },

  goInvOps() {
    wx.navigateTo({ url: '/pages/inv-ops/inv-ops' });
  },

  goToExpenseList() {
    wx.navigateTo({ url: '/pages/expense-list/expense-list' });
  },
  goExpenseApprove() {
    wx.navigateTo({ url: '/pages/expense-list/expense-list?filter=SUBMITTED' });
  },

  goInventory() {
    wx.navigateTo({ url: '/pages/inventory-list/inventory-list' });
  },

  goLinkTickets() { wx.navigateTo({ url: '/pages/link-tickets/link-tickets' }); },
  goCategoryManage() { wx.navigateTo({ url: '/pages/category-manage/category-manage' }); },
  goToMap() {
    wx.switchTab({ url: '/pages/device-list/device-list' });
  },

  // 绑定系统账号 — 弹窗式，不用 wx.showModal
  showBindModal() {
    this.setData({ showBindModal: true, bindUsername: '', bindPassword: '' });
  },

  onBindUsernameInput(e) { this.setData({ bindUsername: e.detail.value }); },
  onBindPasswordInput(e) { this.setData({ bindPassword: e.detail.value }); },
  hideBindModal() { this.setData({ showBindModal: false }); },
  onModalTap() {},

  // 确认绑定
  async handleBind() {
    const { bindUsername, bindPassword } = this.data;
    if (!bindUsername || !bindPassword) {
      wx.showToast({ title: '请输入账号和密码', icon: 'none' });
      return;
    }
    this.setData({ loading: true });
    try {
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
      this.setData({
        showBindModal: false,
        loading: false,
        userInfo: newUser,
        myStats: { pending: 0, inProgress: 0, pendingReview: 0, total: 0 },
    userPermissions: {},
      });
      wx.showToast({ title: '绑定成功！' + newUser.realName, icon: 'success' });
      // 重新加载统计
      this._loadMyStats();
      this.loadMyStats();
      return;
    } catch(e) {
      console.error('绑定失败:', e);
      wx.showToast({ title: (e && e.message) || '绑定失败，请检查账号密码', icon: 'none', duration: 3000 });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadPermissions() {
    try {
      const res = await app.request({ url: '/permissions/check' });
      const perms = res.data || {};
      app.globalData.userPermissions = perms;
      this.setData({ userPermissions: perms });
    } catch(e) { console.error('loadMyStats error:', e); }
  },

});