// pages/inventory-return/inventory-return.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    selectedItems: [],
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      // Load items with stock > 0 for return
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 100 } });
      // Only show items with stock > 0 that could have been issued
      this.setData({ items: res.data.list.filter(i => i.stockQty > 0) });
    } catch(e) {} finally { this.setData({ loading: false }); }
  },

  toggleSelect(e) {
    const idx = e.currentTarget.dataset.idx;
    const item = this.data.items[idx];
    const selected = [...this.data.selectedItems];
    const existIdx = selected.findIndex(s => s.id === item.id);
    if (existIdx >= 0) {
      selected.splice(existIdx, 1);
    } else {
      selected.push({ id: item.id, code: item.code, name: item.name, unit: item.unit, quantity: 1 });
    }
    this.setData({ selectedItems: selected });
  },

  onQtyChange(e) {
    const idx = e.currentTarget.dataset.idx;
    const val = Number(e.detail.value);
    const selected = [...this.data.selectedItems];
    if (val <= 0) { selected.splice(idx, 1); }
    else { selected[idx].quantity = val; }
    this.setData({ selectedItems: selected });
  },

  isSelected(id) {
    return this.data.selectedItems.some(s => s.id === id);
  },

  async submitReturn() {
    if (this.data.selectedItems.length === 0) { wx.showToast({ title: '请选择退还物料', icon: 'none' }); return; }
    wx.showModal({
      title: '确认退还',
      content: `确认退还 ${this.data.selectedItems.length} 种物料？`,
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/technician/return',
            method: 'POST',
            data: { items: this.data.selectedItems.map(s => ({ itemId: s.id, quantity: s.quantity })) },
          });
          wx.showToast({ title: '退还成功', icon: 'success' });
          wx.navigateBack();
        } catch(e) {}
      },
    });
  },
});
