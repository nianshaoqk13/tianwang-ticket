// pages/ticket-detail/ticket-detail.js
const app = getApp();

const statusMap = {
  PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
  PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
};
const typeMap = {
  FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
  INSPECTION: '巡检', UPGRADE: '升级改造', OTHER: '其他',
};

Page({
  data: {
    userInfo: getApp().globalData.userInfo || {},
    ticket: null,
    loading: false,
    commentText: '',
    solutionText: '',
    showCompleteModal: false,
    myId: '',
  },

  onLoad(options) {
    this.setData({ myId: app.globalData.userInfo?.id || '' });
    if (options.id) {
      this.ticketId = options.id;
      this.loadDetail();
    }
  },

  onShow() {
    if (this.ticketId) this.loadDetail();
  },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: `/tickets/${this.ticketId}` });
      const ticket = res.data;
      ticket.statusText = statusMap[ticket.status] || ticket.status;
      ticket.typeText = typeMap[ticket.type] || ticket.type;
      this.setData({ ticket });
    } catch (err) {
      // handled
    } finally {
      this.setData({ loading: false });
    }
  },

  // 开始处理
  async handleStart() {
    wx.showModal({
      title: '确认',
      content: '确认开始处理该工单？',
      success: async (res) => {
        if (res.confirm) {
          await app.request({ url: `/tickets/${this.ticketId}/start`, method: 'POST' });
          wx.showToast({ title: '已开始处理', icon: 'success' });
          this.loadDetail();
        }
      },
    });
  },

  // 显示完成弹窗
  showCompleteForm() {
    this.setData({ showCompleteModal: true, solutionText: '' });
  },

  hideCompleteForm() {
    this.setData({ showCompleteModal: false });
  },

  onSolutionInput(e) {
    this.setData({ solutionText: e.detail.value });
  },

  // 提交完成（含位置打卡）
  async handleComplete() {
    const { solutionText } = this.data;
    if (!solutionText) {
      wx.showToast({ title: '请填写处理方案', icon: 'none' });
      return;
    }

    // 获取位置
    wx.getLocation({
      type: 'gcj02',
      success: async (location) => {
        try {
          await app.request({
            url: `/tickets/${this.ticketId}/complete`,
            method: 'POST',
            data: {
    userInfo: getApp().globalData.userInfo || {},
              solution: solutionText,
              longitude: location.longitude,
              latitude: location.latitude,
            },
          });
          wx.showToast({ title: '提交成功', icon: 'success' });
          this.setData({ showCompleteModal: false });
          this.loadDetail();
        } catch (err) {
          // handled
        }
      },
      fail: async () => {
        // 无位置权限也能提交
        try {
          await app.request({
            url: `/tickets/${this.ticketId}/complete`,
            method: 'POST',
            data: {
    userInfo: getApp().globalData.userInfo || {}, solution: solutionText },
          });
          wx.showToast({ title: '提交成功', icon: 'success' });
          this.setData({ showCompleteModal: false });
          this.loadDetail();
        } catch (err) {
          // handled
        }
      },
    });
  },

  // 评论
  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  async submitComment() {
    if (!this.data.commentText) return;
    await app.request({
      url: `/tickets/${this.ticketId}/comments`,
      method: 'POST',
      data: {
    userInfo: getApp().globalData.userInfo || {}, content: this.data.commentText },
    });
    this.setData({ commentText: '' });
    wx.showToast({ title: '评论成功', icon: 'success' });
    this.loadDetail();
  },

  ,

  goToSteps() {
    wx.navigateTo({ url: '/pages/ticket-steps/ticket-steps?id=' + this.data.ticket.id });
  },
});
