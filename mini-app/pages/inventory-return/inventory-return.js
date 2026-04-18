// pages/inventory-return/inventory-return.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    selectedIds: [],
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 100 } });
      const items = res.data.list.filter(i => i.stockQty > 0).map(i => ({ ...i, returnQty: 1 }));
      this.setData({ items });
    } catch(e) {} finally { this.setData({ loading: false }); }
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const selectedIds = [...this.data.selectedIds];
    const idx = selectedIds.indexOf(id);
    if (idx >= 0) {
      selectedIds.splice(idx, 1);
    } else {
      selectedIds.push(id);
    }
    this.setData({ selectedIds });
  },

  onQtyChange(e) {
    const id = e.currentTarget.dataset.id;
    const val = Number(e.detail.value);
    if (val <= 0) {
      const selectedIds = this.data.selectedIds.filter(sid => sid !== id);
      this.setData({ selectedIds });
    } else {
      const items = this.data.items.map(i => i.id === id ? { ...i, returnQty: val } : i);
      this.setData({ items });
    }
  },

  isSelected(id) {
    return this.data.selectedIds.indexOf(id) >= 0;
  },

  get selectedItems() {
    return this.data.items.filter(i => this.data.selectedIds.indexOf(i.id) >= 0);
  },

  async submitReturn() {
    const items = this.selectedItems;
    if (items.length === 0) { wx.showToast({ title: '请选择退还物料', icon: 'none' }); return; }
    wx.showModal({
      title: '确认退还',
      content: `确认退还 ${items.length} 种物料？`,
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/technician/return',
            method: 'POST',
            data: { items: items.map(i => ({ itemId: i.id, quantity: i.returnQty })) },
          });
          wx.showToast({ title: '退还成功', icon: 'success' });
          wx.navigateBack();
        } catch(e) {}
      },
    });
  },
});
