// pages/index/index.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: { pending: 0, assigned: 0, inProgress: 0, myTickets: 0, urgent: 0, pendingReview: 0, active: 0 },
    todaySteps: { step1: 0, step2: 0, step3: 0, step4: 0, total: 0 },
    userSteps: [],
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
    // 每个 API 独立 try-catch，一个挂不影响其他
    const safeReq = (opts, fallback) => app.request(opts).catch(() => fallback);

    const [statsRes, recentRes, myTicketsRes, todayStepsRes, userStepsRes] = await Promise.all([
      safeReq({ url: '/dashboard/stats' }, null),
      safeReq({ url: '/dashboard/recent', data: { limit: 5 } }, { data: [] }),
      safeReq({ url: '/tickets', data: { pageSize: 1 } }, { data: { total: 0 } }),
      safeReq({ url: '/dashboard/today-steps', data: { permissionGroup: (app.globalData.userInfo && app.globalData.userInfo.permissionGroup) || '' } }, { data: {} }),
      safeReq({ url: '/dashboard/today-user-steps' }, { data: [] }),
    ]);

    // 统计卡片
    if (statsRes && statsRes.data) {
      const d = statsRes.data;
      const dt = (d.devices && d.devices.total) || 1;
      this.setData({
        stats: {
          pending: (d.tickets && d.tickets.pending) || 0,
          assigned: (d.tickets && d.tickets.assigned) || 0,
          inProgress: (d.tickets && d.tickets.inProgress) || 0,
          urgent: (d.tickets && d.tickets.urgent) || 0,
          pendingReview: (d.tickets && d.tickets.pendingReview) || 0,
          active: (d.tickets && d.tickets.active) || 0,
          myTickets: (myTicketsRes && myTicketsRes.data && myTicketsRes.data.total) || 0,
        },
        deviceStats: {
          total: (d.devices && d.devices.total) || 0,
          online: (d.devices && d.devices.online) || 0,
          fault: (d.devices && d.devices.fault) || 0,
          onlineRate: (d.devices && d.devices.onlineRate) || Math.round(((d.devices && d.devices.online) || 0) / dt * 100),
        },
      });
    }

    // 今日步骤完成
    if (todayStepsRes && todayStepsRes.data && todayStepsRes.data.total > 0) {
      this.setData({ todaySteps: todayStepsRes.data });
    } else {
      this.setData({ todaySteps: { step1: 0, step2: 0, step3: 0, step4: 0, total: 0 } });
    }

    // 各人员今日步骤完成
    if (userStepsRes && Array.isArray(userStepsRes.data)) {
      this.setData({ userSteps: userStepsRes.data });
    } else {
      this.setData({ userSteps: [] });
    }

    // 最近工单
    if (recentRes && recentRes.data) {
      const list = Array.isArray(recentRes.data) ? recentRes.data : [];
      this.setData({
        recentTickets: list.map(t => ({
          id: t.id, ticketNo: t.ticketNo, title: t.title,
          type: t.type, priority: t.priority, status: t.status,
          assigneeId: t.assigneeId, createdAt: t.createdAt,
          statusText: { PENDING:'待处理', ASSIGNED:'已指派', IN_PROGRESS:'处理中', PENDING_REVIEW:'待审核', CLOSED:'已关闭', REOPENED:'已重开' }[t.status] || t.status,
          typeText: { FAULT_REPAIR:'故障', REGULAR_MAINT:'维护', EMERGENCY:'紧急', NEW_BUILD:'新建', INSPECTION:'巡检', UPGRADE:'升级', OTHER:'其他' }[t.type] || t.type,
          priorityIcon: t.priority === 'URGENT' ? '🔥' : '',
          creatorName: (t.creator && t.creator.realName) || '',
          assigneeName: (t.assignee && t.assignee.realName) || '',
        })),
      });
    }

    this.setData({ loading: false });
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

  goToWebView() {
    wx.navigateTo({ url: "/pages/webview/webview?url=" + encodeURIComponent("https://yxtx.cxnnn.cn") });
  },

  goToMapWebView() {
    const token = app.globalData.token || wx.getStorageSync('token') || '';
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => wx.redirectTo({ url: '/pages/login/login' }), 1500);
      return;
    }
    const mapUrl = 'https://yxtx.cxnnn.cn/webview/map.html?token=' + encodeURIComponent(token);
    wx.navigateTo({ url: '/pages/webview/webview?url=' + encodeURIComponent(mapUrl) });
  },
  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
