const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    returnMap: {}, // { itemId: quantity }
    selectedCount: 0,
    selectedTotal: 0,
    remark: '',
  },

  onShow() { this.loadData(); },

  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/my-stock' });
      const items = (res.data || []).filter(i => i.quantity > 0).map(i => ({
        id: i.itemId,
        name: i.item.name,
        code: i.item.code,
        unit: i.item.unit || '个',
        myQty: i.quantity,
      }));
      this.setData({ items });
    } catch(e) { console.error('loadData error:', e); } finally { this.setData({ loading: false }); }
  },

  increaseQty(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(i => i.id === id);
    if (!item) return;
    const returnMap = { ...this.data.returnMap };
    const cur = returnMap[id] || 0;
    if (cur >= item.myQty) { wx.showToast({ title: '已达持有上限', icon: 'none' }); return; }
    returnMap[id] = cur + 1;
    this.updateMap(returnMap);
  },

  decreaseQty(e) {
    const id = e.currentTarget.dataset.id;
    const returnMap = { ...this.data.returnMap };
    const cur = returnMap[id] || 0;
    if (cur <= 1) { delete returnMap[id]; } else { returnMap[id] = cur - 1; }
    this.updateMap(returnMap);
  },

  onQtyInput(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(i => i.id === id);
    if (!item) return;
    const val = Math.max(0, Math.min(Number(e.detail.value) || 0, item.myQty));
    const returnMap = { ...this.data.returnMap };
    if (val <= 0) { delete returnMap[id]; } else { returnMap[id] = val; }
    this.updateMap(returnMap);
  },

  updateMap(returnMap) {
    const ids = Object.keys(returnMap);
    this.setData({
      returnMap,
      selectedCount: ids.length,
      selectedTotal: ids.reduce((s, id) => s + returnMap[id], 0),
    });
  },

  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },

  async submitReturn() {
    const { returnMap, remark } = this.data;
    const ids = Object.keys(returnMap);
    if (ids.length === 0) { wx.showToast({ title: '请选择退还物料', icon: 'none' }); return; }

    wx.showModal({
      title: '确认提交',
      content: '退还 ' + ids.length + ' 种物料？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({
            url: '/inventory/return-request',
            method: 'POST',
            data: {
              items: ids.map(id => ({ itemId: id, quantity: returnMap[id] })),
              remark: remark || '退还申请',
            },
          });
          wx.showToast({ title: '退还申请已提交', icon: 'success' });
          this.setData({ returnMap: {}, selectedCount: 0, selectedTotal: 0, remark: '' });
          this.loadData();
        } catch(e) { wx.showToast({ title: e.message || '提交失败', icon: 'none' }); }
      },
    });
  },

  onPullDownRefresh() { this.loadData().then(() => wx.stopPullDownRefresh()); },
});
