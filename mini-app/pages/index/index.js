// pages/index/index.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: { pending: 0, inProgress: 0, myTickets: 0, urgent: 0 },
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
          myTickets: recentRes.data.total,
        },
        recentTickets: recentRes.data.list,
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

  // 创建工单
  goToCreate() {
    wx.navigateTo({ url: '/pages/ticket-create/ticket-create' });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
