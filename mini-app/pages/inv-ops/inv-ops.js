// pages/inv-ops/inv-ops.js
const app = getApp();

Page({
  data: {
    mode: 'inbound', // inbound | outbound
    items: [],
    loading: false,
    keyword: '',
    selectedItem: null,
    quantity: 1,
    remark: '',
    showForm: false,
  },

  onShow() {
    this.loadItems();
  },

  async loadItems() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 200, keyword: this.data.keyword } });
      this.setData({ items: res.data.list || [] });
    } catch(e) { console.error('loadItems error:', e); } finally { this.setData({ loading: false }); }
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value });
    this.loadItems();
  },

  onModeChange(e) {
    this.setData({ mode: e.currentTarget.dataset.mode, showForm: false, selectedItem: null });
  },

  onSelectItem(e) {
    const idx = e.currentTarget.dataset.idx;
    const item = this.data.items[idx];
    this.setData({ selectedItem: item, quantity: 1, remark: '', showForm: true });
  },

  onQtyChange(e) {
    this.setData({ quantity: Math.max(1, Number(e.detail.value) || 1) });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  onCancel() {
    this.setData({ showForm: false, selectedItem: null });
  },

  async onSubmit() {
    const { mode, selectedItem, quantity, remark } = this.data;
    if (!selectedItem || quantity <= 0) return;

    const title = mode === 'inbound' ? '确认入库' : '确认出库';
    const msg = mode === 'inbound'
      ? selectedItem.name + ' 入库 ' + quantity + selectedItem.unit
      : selectedItem.name + ' 出库 ' + quantity + selectedItem.unit;

    wx.showModal({
      title,
      content: msg,
      success: async (res) => {
        if (!res.confirm) return;
        try {
          if (mode === 'inbound') {
            await app.request({
              url: '/inventory/inbound',
              method: 'POST',
              data: { itemId: selectedItem.id, quantity, remark: remark || '入库' },
            });
          } else {
            await app.request({
              url: '/inventory/outbound',
              method: 'POST',
              data: { itemId: selectedItem.id, quantity, technicianId: app.globalData.userInfo.id, remark: remark || '出库' },
            });
          }
          wx.showToast({ title: mode === 'inbound' ? '入库成功' : '出库成功', icon: 'success' });
          this.setData({ showForm: false, selectedItem: null });
          this.loadItems();
        } catch(e) {
          wx.showToast({ title: e.message || '操作失败', icon: 'none' });
        }
      },
    });
  },
});
