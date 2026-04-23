const app = getApp();
const CATEGORIES = [
  { value: 'TRAVEL', label: '交通费' }, { value: 'MEAL', label: '餐饮费' },
  { value: 'ACCOMMODATION', label: '住宿费' }, { value: 'MATERIAL', label: '材料费' },
  { value: 'TOOL', label: '工具费' }, { value: 'COMMUNICATION', label: '通讯费' },
  { value: 'FUEL', label: '油费' }, { value: 'OTHER', label: '其他' },
];

Page({
  data: {
    title: '', remark: '', items: [],
    categoryOptions: CATEGORIES, categoryIndex: 0,
    totalAmount: '0.00',
  },
  onLoad() { this.addItem(); },
  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },
  addItem() {
    const items = [...this.data.items];
    items.push({ category: 'TRAVEL', categoryLabel: '交通费', amount: '', description: '', expenseDate: new Date().toISOString().slice(0, 10) });
    this.setData({ items });
  },
  removeItem(e) {
    const items = [...this.data.items];
    items.splice(e.currentTarget.dataset.idx, 1);
    this.setData({ items });
    this.calcTotal();
  },
  onCategoryChange(e) {
    const idx = e.currentTarget.dataset.idx;
    const ci = Number(e.detail.value);
    const items = [...this.data.items];
    items[idx].category = CATEGORIES[ci].value;
    items[idx].categoryLabel = CATEGORIES[ci].label;
    this.setData({ items });
  },
  onAmountInput(e) {
    const idx = e.currentTarget.dataset.idx;
    const items = [...this.data.items];
    items[idx].amount = e.detail.value;
    this.setData({ items });
    this.calcTotal();
  },
  onDescInput(e) {
    const idx = e.currentTarget.dataset.idx;
    const items = [...this.data.items];
    items[idx].description = e.detail.value;
    this.setData({ items });
  },
  onDateChange(e) {
    const idx = e.currentTarget.dataset.idx;
    const items = [...this.data.items];
    items[idx].expenseDate = e.detail.value;
    this.setData({ items });
  },
  calcTotal() {
    const total = this.data.items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    this.setData({ totalAmount: total.toFixed(2) });
  },
  async saveDraft() {
    if (!this.data.title) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    try {
      await app.request({ url: '/expenses', method: 'POST', data: { title: this.data.title, remark: this.data.remark, items: this.data.items } });
      wx.showToast({ title: '已保存', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch(e) {}
  },
  async saveAndSubmit() {
    if (!this.data.title) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    if (this.data.items.some(i => !i.amount || Number(i.amount) <= 0)) { wx.showToast({ title: '请填写所有金额', icon: 'none' }); return; }
    try {
      const res = await app.request({ url: '/expenses', method: 'POST', data: { title: this.data.title, remark: this.data.remark, items: this.data.items } });
      await app.request({ url: '/expenses/' + res.data.id + '/submit', method: 'POST' });
      wx.showToast({ title: '已提交', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch(e) {}
  },
});
