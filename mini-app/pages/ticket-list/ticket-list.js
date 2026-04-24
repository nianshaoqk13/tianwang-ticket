// pages/ticket-list/ticket-list.js
const app = getApp();

const statusMap = {
  PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
  PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
};

const typeMap = {
  FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
  INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
};

Page({
  data: {
    tickets: [],
    loading: false,
    filters: { status: '', keyword: '' },
    batchMode: false,
    selectedIds: [],
    batchClaiming: false,
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    statusOptions: [
      { value: '', label: '全部' },
      { value: 'MINE', label: '我的' },
      { value: 'CLAIMABLE', label: '可接单' },
      { value: 'PENDING', label: '待处理' },
      { value: 'ASSIGNED', label: '已指派' },
      { value: 'IN_PROGRESS', label: '处理中' },
      { value: 'PENDING_REVIEW', label: '待审核' },
      { value: 'NEW_BUILD', label: '🔧 新建' },
      { value: 'CLOSED', label: '已关闭' },
    ],
  },

  onLoad(options) {
    if (options.status) {
      this.setData({ 'filters.status': options.status });
    }
  },

  onShow() {
    // Pick up filter from home page
    if (app.globalData._ticketFilter) {
      this.setData({ 'filters.status': app.globalData._ticketFilter });
      delete app.globalData._ticketFilter;
    }
    this.loadData(true);
  },

  async loadData(refresh = false) {
    if (this.data.loading) return;
    const page = refresh ? 1 : this.data.page;
    this.setData({ loading: true });

    try {
      const reqData = { page, pageSize: this.data.pageSize };
      const st = this.data.filters.status;
      const myId = app.globalData.userInfo?.id || '';
      if (st === 'CLAIMABLE') {
        // 可接单：全局，所有待处理未指派
        reqData.status = 'PENDING';
        reqData.claimable = '1';
      } else if (st && st !== '') {
        // 具体状态：只看自己的（指派给我的 + 我创建的）
        if (st === 'MINE') {
          reqData.assigneeId = myId;
        } else if (st === 'NEW_BUILD') {
          reqData.type = 'NEW_BUILD';
          reqData.creatorOrAssignee = myId;
        } else {
          reqData.status = st;
          reqData.creatorOrAssignee = myId;
        }
      }
      // 全部（st为空）：不额外限制，用后端默认的可见范围
      if (this.data.filters.keyword) reqData.keyword = this.data.filters.keyword;

      const res = await app.request({
        url: '/tickets',
        data: reqData,
      });

      const tickets = res.data.list.map(t => ({
        ...t,
        statusText: statusMap[t.status] || t.status,
        typeText: typeMap[t.type] || t.type,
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
  loadMore() {
    if (this.data.hasMore && !this.data.loading) this.loadData();
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadData();
    }
  },

  onPullDownRefresh() {
    this.loadData(true).then(() => wx.stopPullDownRefresh());
  },

  // ========== 批量接单 ==========
  toggleBatchMode() {
    this.setData({ batchMode: !this.data.batchMode, selectedIds: [] });
  },
  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const ids = [...this.data.selectedIds];
    const idx = ids.indexOf(id);
    if (idx >= 0) ids.splice(idx, 1); else ids.push(id);
    this.setData({ selectedIds: ids });
  },
  selectAll() {
    const pending = this.data.tickets.filter(t => t.status === 'PENDING').map(t => t.id);
    const allSelected = pending.length > 0 && pending.every(id => this.data.selectedIds.includes(id));
    this.setData({ selectedIds: allSelected ? [] : pending });
  }
  
  ,async batchClaim() {
    if (this.data.selectedIds.length === 0) {
      wx.showToast({ title: '请先选择工单', icon: 'none' }); return;
    }
    wx.showModal({
      title: '批量接单',
      content: '确认接下 ' + this.data.selectedIds.length + ' 个工单？',
      success: async (res) => {
        if (!res.confirm) return;
        this.setData({ batchClaiming: true });
        try {
          const app = getApp();
          const r = await new Promise((resolve, reject) => {
            wx.request({
              url: app.globalData.API_BASE + '/tickets/batch-claim',
              method: 'POST',
              header: { Authorization: 'Bearer ' + wx.getStorageSync('token') },
              data: { ids: this.data.selectedIds },
              success: resolve, fail: reject
            });
          });
          if (r.data.code === 0) {
            wx.showToast({ title: '接单成功 ' + r.data.data.success + ' 条', icon: 'success' });
            this.setData({ batchMode: false, selectedIds: [] });
            this.loadData();
          } else {
            wx.showToast({ title: r.data.message || '接单失败', icon: 'none' });
          }
        } catch(e) {
          wx.showToast({ title: '网络错误', icon: 'none' });
        } finally {
          this.setData({ batchClaiming: false });
        }
      }
    });
  }
});
