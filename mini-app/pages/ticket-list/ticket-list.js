// pages/ticket-list/ticket-list.js
const app = getApp();

const statusMap = {
  PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
  PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
};

Page({
  data: {
    tickets: [],
    loading: false,
    filters: { status: '', keyword: '' },
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    statusOptions: [
      { value: '', label: '全部' },
      { value: 'PENDING', label: '待处理' },
      { value: 'ASSIGNED', label: '已指派' },
      { value: 'IN_PROGRESS', label: '处理中' },
      { value: 'PENDING_REVIEW', label: '待审核' },
      { value: 'COMPLETED', label: '已完成' },
    ],
  },

  onLoad(options) {
    if (options.status) {
      this.setData({ 'filters.status': options.status });
    }
  },

  onShow() {
    this.loadData(true);
  },

  async loadData(refresh = false) {
    if (this.data.loading) return;
    const page = refresh ? 1 : this.data.page;
    this.setData({ loading: true });

    try {
      const res = await app.request({
        url: '/tickets',
        data: {
          page,
          pageSize: this.data.pageSize,
          status: this.data.filters.status || undefined,
          keyword: this.data.filters.keyword || undefined,
        },
      });

      const tickets = res.data.list.map(t => ({
        ...t,
        statusText: statusMap[t.status] || t.status,
      }));

      this.setData({
        tickets: refresh ? tickets : [...this.data.tickets, ...tickets],
        page: page + 1,
        total: res.data.total,
        hasMore: page * this.data.pageSize < res.data.total,
      });
    } catch (err) {
      // handled
    } finally {
      this.setData({ loading: false });
    }
  },

  // 筛选状态
  onStatusChange(e) {
    const status = e.currentTarget.dataset.status;
    this.setData({ 'filters.status': status });
    this.loadData(true);
  },

  // 搜索
  onSearch(e) {
    this.setData({ 'filters.keyword': e.detail.value });
    this.loadData(true);
  },

  // 跳转详情
  goToDetail(e) {
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${e.currentTarget.dataset.id}` });
  },

  // 加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadData();
    }
  },

  onPullDownRefresh() {
    this.loadData(true).then(() => wx.stopPullDownRefresh());
  },
});
