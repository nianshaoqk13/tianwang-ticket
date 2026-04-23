const app = getApp();
const STATUS_MAP = { DRAFT: '草稿', SUBMITTED: '待审批', APPROVED: '已批准', REJECTED: '已拒绝', PAID: '已支付', CANCELLED: '已取消' };
const CAT_MAP = { TRAVEL: '交通费', MEAL: '餐饮费', ACCOMMODATION: '住宿费', MATERIAL: '材料费', TOOL: '工具费', COMMUNICATION: '通讯费', FUEL: '油费', OTHER: '其他' };

Page({
  data: { claim: null, canSubmit: false, canApprove: false, canPay: false, canCancel: false },
  onLoad(e) { this.claimId = e.id; this.loadData(); },
  async loadData() {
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
      const role = app.globalData.userInfo?.role;
      const perms = app.globalData.userPermissions || {};
      const userId = app.globalData.userInfo?.id;
      this.setData({
        claim: c,
        canSubmit: ['DRAFT', 'REJECTED'].includes(c.status) && c.creatorId === userId,
        canApprove: c.status === 'SUBMITTED' && (['ADMIN', 'MANAGER'].includes(role) || perms.expenseApprove),
        canPay: c.status === 'APPROVED' && (['ADMIN', 'MANAGER'].includes(role) || perms.expenseApprove),
        canCancel: ['DRAFT', 'SUBMITTED'].includes(c.status) && c.creatorId === userId,
      });
    } catch(e) { wx.showToast({ title: '加载失败', icon: 'none' }); }
  },
  async handleSubmit() {
    await app.request({ url: '/expenses/' + this.claimId + '/submit', method: 'POST' });
    wx.showToast({ title: '已提交' }); this.loadData();
  },
  async handleApprove() {
    await app.request({ url: '/expenses/' + this.claimId + '/approve', method: 'POST', data: { approved: true } });
    wx.showToast({ title: '已批准' }); this.loadData();
  },
  async handleReject() {
    wx.showModal({
      title: '拒绝原因', editable: true, placeholderText: '请输入拒绝原因',
      success: async (res) => {
        if (res.confirm && res.content) {
          await app.request({ url: '/expenses/' + this.claimId + '/approve', method: 'POST', data: { approved: false, rejectReason: res.content } });
          wx.showToast({ title: '已拒绝' }); this.loadData();
        }
      }
    });
  },
  async handlePay() {
    await app.request({ url: '/expenses/' + this.claimId + '/pay', method: 'POST' });
    wx.showToast({ title: '已支付' }); this.loadData();
  },
  async handleCancel() {
    wx.showModal({
      title: '确认取消', content: '确认取消该报销单？',
      success: async (res) => {
        if (res.confirm) {
          await app.request({ url: '/expenses/' + this.claimId + '/cancel', method: 'POST' });
          wx.showToast({ title: '已取消' }); this.loadData();
        }
      }
    });
  },

  previewAttach(e) {
    const idx = e.currentTarget.dataset.idx;
    const urls = this.data.claim.attachments || [];
    wx.previewImage({ current: urls[idx], urls });
  },
});