const app = getApp();
const STATUS_MAP = { DRAFT: '草稿', SUBMITTED: '待审批', APPROVED: '已批准', REJECTED: '已拒绝', PAID: '已支付', CANCELLED: '已取消' };
const CAT_MAP = { TRAVEL: '交通费', MEAL: '餐饮费', ACCOMMODATION: '住宿费', MATERIAL: '材料费', TOOL: '工具费', COMMUNICATION: '通讯费', FUEL: '油费', OTHER: '其他' };

Page({
  data: { claim: null, loading: false, canSubmit: false, canApprove: false, canPay: false, canCancel: false },
  onLoad(e) { this.claimId = e.id; this.loadData(); },
  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/expenses/' + this.claimId });
      const c = res.data;
      c.statusText = STATUS_MAP[c.status] || c.status;
      c.totalAmount = Number(c.totalAmount).toFixed(2);
      c.createdAtFormatted = c.createdAt ? c.createdAt.substring(0, 16).replace('T', ' ') : '';
      c.items = (c.items || []).map(i => ({
        ...i,
        categoryLabel: CAT_MAP[i.category] || i.category,
        amountFormatted: Number(i.amount).toFixed(2),
        expenseDateFormatted: i.expenseDate ? i.expenseDate.substring(0, 10) : '',
      }));
      const role = (app.globalData.userInfo && app.globalData.userInfo.role) || '';
      const perms = app.globalData.userPermissions || {};
      const userId = (app.globalData.userInfo && app.globalData.userInfo.id) || '';
      this.setData({
        claim: c,
        canSubmit: ['DRAFT', 'REJECTED'].indexOf(c.status) >= 0 && c.creatorId === userId,
        canApprove: c.status === 'SUBMITTED' && (['ADMIN', 'MANAGER'].indexOf(role) >= 0 || perms.expenseApprove),
        canPay: c.status === 'APPROVED' && (['ADMIN', 'MANAGER'].indexOf(role) >= 0 || perms.expenseApprove),
        canCancel: ['DRAFT', 'SUBMITTED'].indexOf(c.status) >= 0 && c.creatorId === userId,
      });
    } catch(e) {
      console.error('loadData error:', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },
  async handleSubmit() {
    try {
      await app.request({ url: '/expenses/' + this.claimId + '/submit', method: 'POST' });
      wx.showToast({ title: '已提交' });
      this.loadData();
    } catch(e) {
      console.error('handleSubmit error:', e);
      wx.showToast({ title: '提交失败', icon: 'none' });
    }
  },
  async handleApprove() {
    try {
      await app.request({ url: '/expenses/' + this.claimId + '/approve', method: 'POST', data: { approved: true } });
      wx.showToast({ title: '已批准' });
      this.loadData();
    } catch(e) {
      console.error('handleApprove error:', e);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },
  async handleReject() {
    wx.showModal({
      title: '拒绝原因', editable: true, placeholderText: '请输入拒绝原因',
      success: async (res) => {
        if (res.confirm && res.content) {
          try {
            await app.request({ url: '/expenses/' + this.claimId + '/approve', method: 'POST', data: { approved: false, rejectReason: res.content } });
            wx.showToast({ title: '已拒绝' });
            this.loadData();
          } catch(e) {
            console.error('handleReject error:', e);
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },
  async handlePay() {
    try {
      await app.request({ url: '/expenses/' + this.claimId + '/pay', method: 'POST' });
      wx.showToast({ title: '已支付' });
      this.loadData();
    } catch(e) {
      console.error('handlePay error:', e);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },
  async handleCancel() {
    wx.showModal({
      title: '确认取消', content: '确认取消该报销单？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await app.request({ url: '/expenses/' + this.claimId + '/cancel', method: 'POST' });
            wx.showToast({ title: '已取消' });
            this.loadData();
          } catch(e) {
            console.error('handleCancel error:', e);
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },

  previewAttach(e) {
    const idx = e.currentTarget.dataset.idx;
    const urls = (this.data.claim && this.data.claim.attachments) || [];
    wx.previewImage({ current: urls[idx], urls });
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
