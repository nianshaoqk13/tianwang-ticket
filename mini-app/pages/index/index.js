// pages/index/index.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: { pending: 0, inProgress: 0, myTickets: 0, urgent: 0, pendingReview: 0, active: 0 },
    deviceStats: { total: 0, online: 0, fault: 0, onlineRate: 0 },
    recentTickets: [],
    loading: false,
    greeting: '',
  },

  onShow() {
    if (!app.globalData.token) {
      setTimeout(() => wx.redirectTo({ url: '/pages/login/login' }), 50);
      return;
    }
    this.setData({ userInfo: app.globalData.userInfo });
    this._setGreeting();
    this.loadData();
  },

  _setGreeting() {
    const h = new Date().getHours();
    let greeting = '晚上好';
    if (h < 6) greeting = '夜深了';
    else if (h < 9) greeting = '早上好';
    else if (h < 12) greeting = '上午好';
    else if (h < 14) greeting = '中午好';
    else if (h < 18) greeting = '下午好';
    this.setData({ greeting });
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const [statsRes, recentRes] = await Promise.all([
        app.request({ url: '/dashboard/stats' }),
        app.request({ url: '/tickets', data: { pageSize: 5 } }),
      ]);

      const d = statsRes.data;
      const deviceTotal = d.devices.total || 1;
      this.setData({
        stats: {
          pending: d.tickets.pending,
          inProgress: d.tickets.inProgress,
          urgent: d.tickets.urgent,
          pendingReview: d.tickets.pendingReview || 0,
          active: d.tickets.active || 0,
          myTickets: recentRes.data.total,
        },
        recentTickets: recentRes.data.list.map(t => ({
          ...t,
          statusText: { PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中', PENDING_REVIEW: '待审核', CLOSED: '已关闭', REOPENED: '已重开' }[t.status] || t.status,
          priorityIcon: t.priority === 'URGENT' ? '🔥' : '',
        })),
        deviceStats: {
          total: d.devices.total,
          online: d.devices.online,
          fault: d.devices.fault,
          onlineRate: d.devices.onlineRate || Math.round(d.devices.online / deviceTotal * 100),
        },
      });
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  goToTicketList(e) {
    const status = e.currentTarget.dataset.status;
    wx.switchTab({ url: '/pages/ticket-list/ticket-list' });
    if (status) {
      // Store filter for ticket-list page to pick up
      app.globalData._ticketFilter = status;
    }
  },

  goToCreate() {
    wx.navigateTo({ url: '/pages/ticket-create/ticket-create' });
  },

  goToDetail(e) {
    wx.navigateTo({ url: '/pages/ticket-detail/ticket-detail?id=' + e.currentTarget.dataset.id });
  },

  goToDeviceList() {
    wx.navigateTo({ url: '/pages/device-list/device-list' });
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
