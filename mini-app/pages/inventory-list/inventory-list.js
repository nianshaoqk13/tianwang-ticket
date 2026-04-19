// pages/inventory-list/inventory-list.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    keyword: '',
    cart: [], // {item, quantity}
    showCart: false,
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 100, keyword: this.data.keyword } });
      this.setData({ items: res.data.list });
    } catch(e) {} finally { this.setData({ loading: false }); }
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value });
    this.loadData();
  },

  // 添加到领用单
  addToCart(e) {
    const idx = e.currentTarget.dataset.idx;
    const item = this.data.items[idx];
    if (item.stockQty <= 0) { wx.showToast({ title: '库存不足', icon: 'none' }); return; }
    const cart = [...this.data.cart];
    const existing = cart.find(c => c.item.id === item.id);
    if (existing) {
      if (existing.quantity < item.stockQty) existing.quantity++;
    } else {
      cart.push({ item: { id: item.id, code: item.code, name: item.name, unit: item.unit, stockQty: item.stockQty }, quantity: 1 });
    }
    this.setData({ cart });
    wx.showToast({ title: '已添加', icon: 'success' });
  },

  // 修改数量
  onQtyChange(e) {
    const idx = e.currentTarget.dataset.idx;
    const val = Number(e.detail.value);
    const cart = [...this.data.cart];
    if (val <= 0) { cart.splice(idx, 1); }
    else { cart[idx].quantity = Math.min(val, cart[idx].item.stockQty); }
    this.setData({ cart });
  },

  removeFromCart(e) {
    const idx = e.currentTarget.dataset.idx;
    const cart = [...this.data.cart];
    cart.splice(idx, 1);
    this.setData({ cart });
  },

  toggleCart() {
    this.setData({ showCart: !this.data.showCart });
  },

  // 提交领用
  async submitRequisition() {
    if (this.data.cart.length === 0) { wx.showToast({ title: '请先添加物料', icon: 'none' }); return; }
    wx.showModal({
      title: '确认领用',
      content: `确认领用 ${this.data.cart.length} 种物料？`,
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/technician/outbound',
            method: 'POST',
            data: { items: this.data.cart.map(c => ({ itemId: c.item.id, quantity: c.quantity })) },
          });
          wx.showToast({ title: '领用成功', icon: 'success' });
          this.setData({ cart: [] });
          this.loadData();
        } catch(e) {}
      },
    });
  },

  // 跳转到退还页面
  goCheck() {
    wx.navigateTo({ url: '/pages/inventory-check/inventory-check' });
  },

  goReturn() {
    wx.navigateTo({ url: '/pages/inventory-return/inventory-return' });
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },
});
