// pages/my-stock/my-stock.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    totalItems: 0,
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/my-stock' });
      const items = (res.data || []).map(i => ({
        id: i.itemId,
        name: i.item.name,
        code: i.item.code,
        unit: i.item.unit,
        category: i.item.category || '未分类',
        specification: i.item.specification || '',
        quantity: i.quantity,
      }));
      this.setData({ items, totalItems: items.length });
    } catch(e) {
      console.error('loadData error:', e);
    } finally {
      this.setData({ loading: false });
    }
  },

  goReturn() {
    wx.navigateTo({ url: '/pages/inventory-return/inventory-return' });
  },

  goRequest() {
    wx.navigateTo({ url: '/pages/inventory-list/inventory-list' });
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
