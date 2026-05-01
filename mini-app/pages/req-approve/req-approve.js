// pages/req-approve/req-approve.js
const app = getApp();

Page({
  data: {
    tabs: ['待审批', '已处理'],
    activeTab: 0,
    list: [],
    loading: false,
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const status = this.data.activeTab === 0 ? 'PENDING' : '';
      const res = await app.request({ url: '/inventory/requisitions', data: { status, pageSize: 50 } });
      this.setData({ list: res.data.list || [] });
    } catch(e) { console.error('loadData error:', e); } finally { this.setData({ loading: false }); }
  },

  onTabChange(e) {
    this.setData({ activeTab: e.currentTarget.dataset.idx, list: [] });
    this.loadData();
  },

  // 批准
  async onApprove(e) {
    const id = e.currentTarget.dataset.id;
    const req = this.data.list.find(r => r.id === id);
    if (!req) return;
    const items = req.items.map(i => ({ itemId: i.itemId, approvedQty: i.quantity }));
    wx.showModal({
      title: '确认批准',
      content: '批准该' + (req.type === 'REQUISITION' ? '领用' : '退还') + '申请？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/requisition/' + id + '/approve',
            method: 'POST',
            data: { approved: true, items },
          });
          wx.showToast({ title: '已批准', icon: 'success' });
          this.loadData();
        } catch(e) { console.error('onApprove error:', e); }
      },
    });
  },

  // 拒绝
  async onReject(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '拒绝申请',
      editable: true,
      placeholderText: '填写拒绝原因',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/requisition/' + id + '/approve',
            method: 'POST',
            data: { approved: false, rejectReason: res.content || '审批拒绝' },
          });
          wx.showToast({ title: '已拒绝', icon: 'success' });
          this.loadData();
        } catch(e) { console.error('onReject error:', e); }
      },
    });
  },

  typeText(t) { return t === 'REQUISITION' ? '领用' : '退还'; },
  statusText(s) { return { PENDING: '待审批', APPROVED: '已批准', REJECTED: '已拒绝' }[s] || s; },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
