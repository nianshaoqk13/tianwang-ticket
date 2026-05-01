// pages/transfer-approve/transfer-approve.js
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
      const res = await app.request({ url: '/inventory/transfers', data: { status, pageSize: 50 } });
      this.setData({ list: res.data.list || [] });
    } catch(e) { console.error('loadData error:', e); } finally { this.setData({ loading: false }); }
  },

  onTabChange(e) {
    this.setData({ activeTab: e.currentTarget.dataset.idx, list: [] });
    this.loadData();
  },

  async onApprove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认批准',
      content: '批准该调拨申请？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/transfer/' + id + '/approve',
            method: 'POST',
            data: { approved: true },
          });
          wx.showToast({ title: '已批准', icon: 'success' });
          this.loadData();
        } catch(e) { wx.showToast({ title: e.message || '操作失败', icon: 'none' }); }
      },
    });
  },

  async onReject(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '拒绝调拨',
      editable: true,
      placeholderText: '填写拒绝原因',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/transfer/' + id + '/approve',
            method: 'POST',
            data: { approved: false, remark: res.content || '审批拒绝' },
          });
          wx.showToast({ title: '已拒绝', icon: 'success' });
          this.loadData();
        } catch(e) { wx.showToast({ title: e.message || '操作失败', icon: 'none' }); }
      },
    });
  },

  statusText(s) {
    return { PENDING: '待审批', APPROVED: '已批准', REJECTED: '已拒绝', COMPLETED: '已完成', CANCELLED: '已取消' }[s] || s;
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});