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
    allSelected: false,
    batchClaiming: false,
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    statusOptions: [
      { value: '', label: '全部', count: 0 },
      { value: 'MINE', label: '我的', count: 0 },
      { value: 'CLAIMABLE', label: '可接单', count: 0 },
      { value: 'PENDING', label: '待处理', count: 0 },
      { value: 'ASSIGNED', label: '已指派', count: 0 },
      { value: 'IN_PROGRESS', label: '处理中', count: 0 },
      { value: 'CLOSED', label: '已关闭', count: 0 },
    ],
  },

  onLoad(options) {
    if (options.status) {
      this.setData({ 'filters.status': options.status });
    }
  },

  onShow() {
    if (app.globalData._ticketFilter) {
      this.setData({ 'filters.status': app.globalData._ticketFilter });
      delete app.globalData._ticketFilter;
    }
    this.loadData(true);
  },

  async loadData(refresh) {
    if (this.data.loading) return;
    var page = refresh ? 1 : this.data.page;
    this.setData({ loading: true });

    try {
      var reqData = { page: page, pageSize: this.data.pageSize };
      var st = this.data.filters.status;
      var myId = (app.globalData.userInfo && app.globalData.userInfo.id) || '';
      if (st === 'CLAIMABLE') {
        reqData.status = 'PENDING';
        reqData.claimable = '1';
      } else if (st && st !== '') {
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
      if (this.data.filters.keyword) reqData.keyword = this.data.filters.keyword;

      var res = await app.request({ url: '/tickets', data: reqData });

      var tickets = res.data.list.map(function(t) {
        return Object.assign({}, t, {
          statusText: statusMap[t.status] || t.status,
          typeText: typeMap[t.type] || t.type,
        });
      });

      var newTickets = refresh ? tickets : this.data.tickets.concat(tickets);
      this.setData({
        tickets: newTickets,
        page: page + 1,
        total: res.data.total,
        hasMore: page * this.data.pageSize < res.data.total,
      });

      if (this.data.batchMode) {
        var pending = newTickets.filter(function(t) { return t.status === 'PENDING'; }).map(function(t) { return t.id; });
        var allSel = pending.length > 0 && pending.every(function(id) { return this.data.selectedIds.indexOf(id) >= 0; }.bind(this));
        this.setData({ allSelected: allSel });
      }
    } catch (err) {
      console.error('loadData error:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  onStatusChange(e) {
    var status = e.currentTarget.dataset.status;
    this.setData({ 'filters.status': status });
    this.loadData(true);
  },

  onSearch(e) {
    this.setData({ 'filters.keyword': e.detail.value });
    this.loadData(true);
  },

  clearSearch() {
    this.setData({ 'filters.keyword': '' });
    this.loadData(true);
  },

  goToDetail(e) {
    wx.navigateTo({ url: '/pages/ticket-detail/ticket-detail?id=' + e.currentTarget.dataset.id });
  },

  loadMore() {
    if (this.data.hasMore && !this.data.loading) this.loadData();
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadData();
    }
  },

  onPullDownRefresh() {
    this.loadData(true).then(function() { wx.stopPullDownRefresh(); });
  },

  toggleBatchMode() {
    this.setData({ batchMode: !this.data.batchMode, selectedIds: [], allSelected: false });
  },

  toggleSelect(e) {
    var id = e.currentTarget.dataset.id;
    var ticket = null;
    for (var i = 0; i < this.data.tickets.length; i++) {
      if (this.data.tickets[i].id === id) { ticket = this.data.tickets[i]; break; }
    }
    if (ticket && ticket.status !== 'PENDING') return;
    var ids = this.data.selectedIds.slice();
    var idx = ids.indexOf(id);
    if (idx >= 0) ids.splice(idx, 1); else ids.push(id);

    var pending = this.data.tickets.filter(function(t) { return t.status === 'PENDING'; }).map(function(t) { return t.id; });
    var allSel = pending.length > 0 && pending.every(function(pid) { return ids.indexOf(pid) >= 0; });
    this.setData({ selectedIds: ids, allSelected: allSel });
  },

  selectAll() {
    if (this.data.allSelected) {
      this.setData({ selectedIds: [], allSelected: false });
    } else {
      var pending = this.data.tickets.filter(function(t) { return t.status === 'PENDING'; }).map(function(t) { return t.id; });
      this.setData({ selectedIds: pending, allSelected: true });
    }
  },

  async batchClaim() {
    if (this.data.selectedIds.length === 0) {
      wx.showToast({ title: '请先选择工单', icon: 'none' }); return;
    }
    var that = this;
    wx.showModal({
      title: '批量接单',
      content: '确认接下 ' + this.data.selectedIds.length + ' 个工单？',
      success: async function(res) {
        if (!res.confirm) return;
        that.setData({ batchClaiming: true });
        try {
          var r = await new Promise(function(resolve, reject) {
            wx.request({
              url: app.globalData.API_BASE + '/tickets/batch-claim',
              method: 'POST',
              header: { Authorization: 'Bearer ' + wx.getStorageSync('token') },
              data: { ids: that.data.selectedIds },
              success: resolve, fail: reject
            });
          });
          if (r.data.code === 0) {
            wx.showToast({ title: '接单成功 ' + r.data.data.success + ' 条', icon: 'success' });
            that.setData({ batchMode: false, selectedIds: [], allSelected: false });
            that.loadData(true);
          } else {
            wx.showToast({ title: r.data.message || '接单失败', icon: 'none' });
          }
        } catch(e) {
          console.error('batchClaim error:', e);
          wx.showToast({ title: '网络错误', icon: 'none' });
        } finally {
          that.setData({ batchClaiming: false });
        }
      }
    });
  }
});
