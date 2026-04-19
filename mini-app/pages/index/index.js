// pages/index/index.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: { pending: 0, inProgress: 0, myTickets: 0, urgent: 0, pendingReview: 0 },
    deviceStats: { total: 0, online: 0, fault: 0 },
    recentTickets: [],
    loading: false,
  },

  onShow() {
    if (!app.globalData.token) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this.setData({ userInfo: app.globalData.userInfo });
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const [statsRes, recentRes] = await Promise.all([
        app.request({ url: '/dashboard/stats' }),
        app.request({ url: '/tickets', data: { pageSize: 5 } }),
      ]);

      this.setData({
        stats: {
          pending: statsRes.data.tickets.pending,
          inProgress: statsRes.data.tickets.inProgress,
          urgent: statsRes.data.tickets.urgent,
          pendingReview: statsRes.data.tickets.pendingReview || 0,
          myTickets: recentRes.data.total,
        },
        recentTickets: recentRes.data.list,
        deviceStats: {
          total: statsRes.data.devices.total,
          online: statsRes.data.devices.online,
          fault: statsRes.data.devices.fault,
        },
      });
    } catch (err) {
      // handled
    } finally {
      this.setData({ loading: false });
    }
  },

  // 跳转工单列表（带筛选）
  goToTicketList(e) {
    const status = e.currentTarget.dataset.status;
    wx.navigateTo({ url: `/pages/ticket-list/ticket-list?status=${status || ''}` });
  },

  // 跳转工单详情
  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${id}` });
  },

  // 跳转设备列表
  goToDeviceList() {
    wx.switchTab({ url: '/pages/device-list/device-list' });
  },

  // 创建工单
  goToCreate() {
    wx.navigateTo({ url: '/pages/ticket-create/ticket-create' });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
