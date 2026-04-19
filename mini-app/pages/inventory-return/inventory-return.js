// pages/inventory-return/inventory-return.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    selectedMap: {},  // { id: returnQty }
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      // 获取当前用户有领用记录的物料（通过 technician/outbound 返回）
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 200 } });
      const items = (res.data.list || []).map(i => ({
        ...i,
        statusText: i.stockQty <= 0 ? '库存不足' : ('库存: ' + i.stockQty + (i.unit || '个')),
        canReturn: i.stockQty > 0,
      }));
      this.setData({ items });
    } catch(e) {
      console.error('loadData error:', e);
    } finally {
      this.setData({ loading: false });
    }
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(i => i.id === id);
    if (!item || !item.canReturn) {
      wx.showToast({ title: '库存不足', icon: 'none' });
      return;
    }
    const selectedMap = { ...this.data.selectedMap };
    if (selectedMap[id]) {
      delete selectedMap[id];
    } else {
      selectedMap[id] = 1;
    }
    this.setData({ selectedMap });
  },

  onQtyChange(e) {
    const id = e.currentTarget.dataset.id;
    const val = Math.max(0, Number(e.detail.value) || 0);
    const item = this.data.items.find(i => i.id === id);
    if (!item) return;
    const selectedMap = { ...this.data.selectedMap };
    if (val <= 0) {
      delete selectedMap[id];
    } else {
      selectedMap[id] = Math.min(val, item.stockQty);
    }
    this.setData({ selectedMap });
  },

  isSelected(id) {
    return !!this.data.selectedMap[id];
  },

  getSelectedCount() {
    return Object.keys(this.data.selectedMap).length;
  },

  async submitReturn() {
    const selectedMap = this.data.selectedMap;
    const ids = Object.keys(selectedMap);
    if (ids.length === 0) {
      wx.showToast({ title: '请选择退还物料', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认退还',
      content: '确认退还 ' + ids.length + ' 种物料？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const items = ids.map(id => ({ itemId: id, quantity: selectedMap[id] }));
          // 逐个退还
          for (const item of items) {
            await app.request({
              url: '/inventory/technician/return',
              method: 'POST',
              data: item,
            });
          }
          wx.showToast({ title: '退还成功', icon: 'success' });
          this.setData({ selectedMap: {} });
          this.loadData();
        } catch(e) {
          wx.showToast({ title: e.message || '退还失败', icon: 'none' });
        }
      },
    });
  },
});
