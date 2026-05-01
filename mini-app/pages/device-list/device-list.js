const app = getApp();
Page({
  data: {
    devices: [], loading: false, categories: [],
    filters: { keyword: '', status: '', categoryId: '' },
    page: 1, pageSize: 20, total: 0, hasMore: true,
    statusOptions: [
      { value: '', label: '全部' },
      { value: 'ONLINE', label: '在线' },
      { value: 'OFFLINE', label: '待新建' },
      { value: 'FAULT', label: '故障' },
      { value: 'MAINTENANCE', label: '维护中' },
    ],
  },
  onShow() { this.loadCategories(); this.loadData(true); },
  async loadCategories() {
    try { const res = await app.request({ url: '/device-categories/regions' }); this.setData({ categories: res.data || [] }); } catch(e) { console.error('loadCategories error:', e); }
  },
  async loadData(refresh = false) {
    if (this.data.loading) return;
    const page = refresh ? 1 : this.data.page;
    this.setData({ loading: true });
    try {
      const reqData = { page, pageSize: this.data.pageSize };
      if (this.data.filters.keyword) reqData.keyword = this.data.filters.keyword;
      if (this.data.filters.status) reqData.status = this.data.filters.status;
      if (this.data.filters.categoryId) reqData.categoryId = this.data.filters.categoryId;
      const res = await app.request({ url: '/devices', data: reqData });
      const devices = res.data.list.map(d => ({
        ...d,
        statusText: { ONLINE: '在线', OFFLINE: '待新建', FAULT: '故障', MAINTENANCE: '维护中', DECOMMISSIONED: '已停用' }[d.status] || d.status,
      }));
      this.setData({
        devices: refresh ? devices : [...this.data.devices, ...devices],
        page: page + 1, total: res.data.total,
        hasMore: page * this.data.pageSize < res.data.total,
      });
    } catch(err) { console.error('loadData error:', err); } finally { this.setData({ loading: false }); }
  },
  onSearch(e) { this.setData({ 'filters.keyword': e.detail.value }); this.loadData(true); },
  onFilter(e) {
    const status = e.currentTarget.dataset.status || '';
    this.setData({ 'filters.status': this.data.filters.status === status ? '' : status });
    this.loadData(true);
  },
  onDeviceLongPress(e) {
    const device = this.data.devices[e.currentTarget.dataset.idx];
    if (!device) return;
    wx.showActionSheet({
      itemList: ['📍 校准经纬度'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showModal({
            title: '校准经纬度',
            content: '将 ' + device.name + ' 的经纬度更新为当前位置？',
            success: (r) => {
              if (!r.confirm) return;
              wx.getLocation({
                type: 'gcj02',
                success: async (loc) => {
                  try {
                    await app.request({
                      url: '/devices/' + device.id + '/photos',
                      method: 'PUT',
                      data: { longitude: loc.longitude, latitude: loc.latitude },
                    });
                    wx.showToast({ title: '校准成功', icon: 'success' });
                    this.loadData(true);
                  } catch(e) { wx.showToast({ title: '校准失败', icon: 'none' }); }
                },
                fail: () => wx.showToast({ title: '获取位置失败', icon: 'none' }),
              });
            },
          });
        }
      },
    });
  },

  goToDetail(e) { wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + e.currentTarget.dataset.id }); },
  goCreate() { wx.navigateTo({ url: '/pages/device-create/device-create' }); },
  onReachBottom() { if (this.data.hasMore && !this.data.loading) this.loadData(); },
  onPullDownRefresh() { this.loadData(true).then(() => wx.stopPullDownRefresh()); },
});
