const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    keyword: '',
    cartMap: {}, // { itemId: quantity }
    selectedCount: 0,
    selectedTotal: 0,
    remark: '',
  },

  onShow() { this.loadData(); },

  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 200, keyword: this.data.keyword } });
      this.setData({ items: res.data.list || [] });
    } catch(e) { console.error('loadData error:', e); } finally { this.setData({ loading: false }); }
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value });
    this.loadData();
  },

  // 数量操作
  increaseQty(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(i => i.id === id);
    if (!item) return;
    const cartMap = { ...this.data.cartMap };
    const cur = cartMap[id] || 0;
    if (cur >= item.stockQty) { wx.showToast({ title: '已达库存上限', icon: 'none' }); return; }
    cartMap[id] = cur + 1;
    this.updateCart(cartMap);
  },

  decreaseQty(e) {
    const id = e.currentTarget.dataset.id;
    const cartMap = { ...this.data.cartMap };
    const cur = cartMap[id] || 0;
    if (cur <= 1) { delete cartMap[id]; } else { cartMap[id] = cur - 1; }
    this.updateCart(cartMap);
  },

  onCartQtyInput(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(i => i.id === id);
    if (!item) return;
    const val = Math.max(0, Math.min(Number(e.detail.value) || 0, item.stockQty));
    const cartMap = { ...this.data.cartMap };
    if (val <= 0) { delete cartMap[id]; } else { cartMap[id] = val; }
    this.updateCart(cartMap);
  },

  updateCart(cartMap) {
    const ids = Object.keys(cartMap);
    const selectedCount = ids.length;
    const selectedTotal = ids.reduce((s, id) => s + cartMap[id], 0);
    this.setData({ cartMap, selectedCount, selectedTotal });
  },

  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },

  async submitRequisition() {
    const { cartMap, remark } = this.data;
    const ids = Object.keys(cartMap);
    if (ids.length === 0) { wx.showToast({ title: '请先选择物料', icon: 'none' }); return; }

    wx.showModal({
      title: '确认提交',
      content: '提交 ' + ids.length + ' 种物料的领用申请？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/requisition',
            method: 'POST',
            data: {
              items: ids.map(id => ({ itemId: id, quantity: cartMap[id] })),
              remark: remark || '领用申请',
            },
          });
          wx.showToast({ title: '申请已提交', icon: 'success' });
          this.setData({ cartMap: {}, selectedCount: 0, selectedTotal: 0, remark: '' });
          this.loadData();
        } catch(e) { wx.showToast({ title: e.message || '提交失败', icon: 'none' }); }
      },
    });
  },

  goMyStock() { wx.navigateTo({ url: '/pages/my-stock/my-stock' }); },
  goReturn() { wx.navigateTo({ url: '/pages/inventory-return/inventory-return' }); },
  onPullDownRefresh() { this.loadData().then(() => wx.stopPullDownRefresh()); },
});
