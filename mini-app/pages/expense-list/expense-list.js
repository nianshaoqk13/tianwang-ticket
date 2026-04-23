const app = getApp();
const STATUS_MAP = { DRAFT: '草稿', SUBMITTED: '待审批', APPROVED: '已批准', REJECTED: '已拒绝', PAID: '已支付', CANCELLED: '已取消' };

Page({
  data: { list: [], stats: { total: 0, submitted: 0, approved: 0, paid: 0, totalAmount: 0 }, loading: false, filter: '' },
  onLoad(options) { if (options.filter) this.setData({ filter: options.filter }); },
  onShow() { this.loadData(); },
  setFilter(e) { this.setData({ filter: e.currentTarget.dataset.val }); this.loadData(); },
  async loadData() {
    this.setData({ loading: true });
    try {
      const params = { pageSize: 50 };
      if (this.data.filter) params.status = this.data.filter;
      const [listRes, statsRes] = await Promise.all([
        app.request({ url: '/expenses', data: params }),
        app.request({ url: '/expenses/stats' }),
      ]);
      this.setData({
        list: (listRes.data.list || []).map(c => ({
          ...c,
          statusText: STATUS_MAP[c.status] || c.status,
          totalAmount: Number(c.totalAmount).toFixed(2),
        })),
        stats: statsRes.data,
      });
    } catch(e) { console.error(e); }
    finally { this.setData({ loading: false }); }
  },
  goCreate() { wx.navigateTo({ url: '/pages/expense-create/expense-create' }); },
  goDetail(e) { wx.navigateTo({ url: '/pages/expense-detail/expense-detail?id=' + e.currentTarget.dataset.id }); },
  onPullDownRefresh() { this.loadData().then(() => wx.stopPullDownRefresh()); },
});
