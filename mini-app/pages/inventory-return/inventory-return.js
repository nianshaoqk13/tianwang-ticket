// pages/inventory-return/inventory-return.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    selectedMap: {},  // { id: returnQty }
    selectedCount: 0,
    remark: '',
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
        category: i.item.category,
        specification: i.item.specification,
        myQty: i.quantity,
        statusText: '持有: ' + i.quantity + (i.item.unit || '个'),
      }));
      this.setData({ items });
    } catch(e) {
      console.error('loadData error:', e);
    } finally {
      this.setData({ loading: false });
    }
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(i => i.id === id);
    if (!item || item.myQty <= 0) {
      wx.showToast({ title: '没有可退还的库存', icon: 'none' });
      return;
    }
    const selectedMap = { ...this.data.selectedMap };
    if (selectedMap[id]) {
      delete selectedMap[id];
    } else {
      selectedMap[id] = 1;
    }
    this.setData({ selectedMap });
    this.updateSelectedCount();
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
      selectedMap[id] = Math.min(val, item.myQty);
    }
    this.setData({ selectedMap });
    this.updateSelectedCount();
  },

  getSelectedCount() {
    return Object.keys(this.data.selectedMap).filter(id => this.data.selectedMap[id] > 0).length;
  },
  updateSelectedCount() {
    const count = Object.keys(this.data.selectedMap).filter(id => this.data.selectedMap[id] > 0).length;
    this.setData({ selectedCount: count });
  },

  // 提交退还申请
  async submitReturn() {
    const selectedMap = this.data.selectedMap;
    const ids = Object.keys(selectedMap);
    if (ids.length === 0) {
      wx.showToast({ title: '请选择退还物料', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认提交',
      content: '提交 ' + ids.length + ' 种物料的退还申请？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const items = ids.map(id => ({ itemId: id, quantity: selectedMap[id] }));
          await app.request({
            url: '/inventory/return-request',
            method: 'POST',
            data: { items, remark: this.data.remark || '退还申请' },
          });
          wx.showToast({ title: '退还申请已提交，等待审批', icon: 'success' });
          this.setData({ selectedMap: {}, remark: '' });
          this.loadData();
        } catch(e) {
          wx.showToast({ title: e.message || '提交失败', icon: 'none' });
        }
      },
    });
  },

  goMyStock() {
    wx.navigateTo({ url: '/pages/my-stock/my-stock' });
  },
});
