// pages/inventory-check/inventory-check.js
const app = getApp();

Page({
  data: {
    items: [],
    loading: false,
    submitting: false,
    actualCounts: {},  // { id: number }
    keyword: '',
    showMode: 'all',  // all | diff | profit | loss
    stats: { total: 0, diff: 0, profit: 0, loss: 0 },
    filteredItems: [],
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/inventory/items', data: { pageSize: 500 } });
      const items = (res.data.list || []).map(i => ({
        ...i,
        diff: 0,
        diffText: '—',
        statusText: '正常',
      }));
      // Initialize actualCounts with system counts
      const actualCounts = {};
      items.forEach(i => { actualCounts[i.id] = i.stockQty; });
      this.setData({ items, actualCounts, loading: false });
      this.updateStats();
      this._refreshFiltered();
    } catch(e) {
      console.error('loadData error:', e);
      this.setData({ loading: false });
    }
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value });
    this._refreshFiltered();
  },

  onShowModeChange(e) {
    const modes = ['all', 'diff', 'profit', 'loss'];
    this.setData({ showMode: modes[e.detail.value] });
    this._refreshFiltered();
  },

  onCountInput(e) {
    const id = e.currentTarget.dataset.id;
    const val = Math.max(0, Number(e.detail.value) || 0);
    const actualCounts = { ...this.data.actualCounts };
    actualCounts[id] = val;
    this.setData({ actualCounts });
    this.updateItemDiff(id);
    this.updateStats();
    this._refreshFiltered();
  },

  updateItemDiff(id) {
    const items = this.data.items.map(i => {
      if (i.id !== id) return i;
      const actual = this.data.actualCounts[id] || 0;
      const diff = actual - i.stockQty;
      return {
        ...i,
        diff,
        diffText: diff === 0 ? '—' : (diff > 0 ? '+' + diff : String(diff)),
        statusText: diff > 0 ? '盘盈' : diff < 0 ? '盘亏' : '正常',
      };
    });
    this.setData({ items });
  },

  updateStats() {
    const items = this.data.items;
    let diff = 0, profit = 0, loss = 0;
    items.forEach(i => {
      if (i.diff > 0) { diff++; profit++; }
      else if (i.diff < 0) { diff++; loss++; }
    });
    this.setData({ stats: { total: items.length, diff, profit, loss } });
  },

  getFilteredItems() {
    let items = this.data.items;
    if (this.data.keyword) {
      const kw = this.data.keyword.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(kw) || i.code.toLowerCase().includes(kw));
    }
    if (this.data.showMode === 'diff') items = items.filter(i => i.diff !== 0);
    else if (this.data.showMode === 'profit') items = items.filter(i => i.diff > 0);
    else if (this.data.showMode === 'loss') items = items.filter(i => i.diff < 0);
    return items;
  },
  _refreshFiltered() {
    this.setData({ filteredItems: this.getFilteredItems() });
  },

  resetAll() {
    const actualCounts = {};
    this.data.items.forEach(i => { actualCounts[i.id] = i.stockQty; });
    this.setData({ actualCounts });
    this.data.items.forEach(i => this.updateItemDiff(i.id));
    this.updateStats();
    this._refreshFiltered();
  },

  async submitCheck() {
    const changes = this.data.items.filter(i => i.diff !== 0);
    if (changes.length === 0) {
      wx.showToast({ title: '无差异，无需调整', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认盘点',
      content: '共 ' + changes.length + ' 项有差异，确认提交调整？',
      success: async (res) => {
        if (!res.confirm) return;
        this.setData({ submitting: true });
        let success = 0, failed = 0;
        for (const item of changes) {
          try {
            await app.request({
              url: '/inventory/adjust',
              method: 'POST',
              data: { itemId: item.id, newQty: this.data.actualCounts[item.id], remark: '盘点调整: ' + item.stockQty + ' → ' + this.data.actualCounts[item.id] },
            });
            success++;
          } catch(e) { failed++; }
        }
        this.setData({ submitting: false });
        wx.showModal({
          title: failed === 0 ? '盘点完成' : '部分完成',
          content: '成功 ' + success + ' 项' + (failed > 0 ? '，失败 ' + failed + ' 项' : ''),
          showCancel: false,
          success: () => this.loadData(),
        });
      },
    });
  },
});
