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
      const [statsRes, recentRes, myTicketsRes] = await Promise.all([
        app.request({ url: '/dashboard/stats' }),
        app.request({ url: '/dashboard/recent', data: { limit: 5 } }),
        app.request({ url: '/tickets', data: { pageSize: 1, status: '' } }).catch(() => ({ data: { total: 0 } })),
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
          myTickets: myTicketsRes.data.total || 0,
        },
        recentTickets: (recentRes.data || []).map(t => ({
          ...t,
          statusText: { PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中', PENDING_REVIEW: '待审核', CLOSED: '已关闭', REOPENED: '已重开' }[t.status] || t.status,
          typeText: { FAULT_REPAIR: '故障', REGULAR_MAINT: '维护', EMERGENCY: '紧急', NEW_BUILD: '新建', INSPECTION: '巡检', UPGRADE: '升级', OTHER: '其他' }[t.type] || t.type,
          priorityIcon: t.priority === 'URGENT' ? '🔥' : '',
          creatorName: t.creator?.realName || '',
          assigneeName: t.assignee?.realName || '',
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
