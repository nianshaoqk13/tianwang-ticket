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
    attachments: [], // { tempPath, url, uploaded }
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

  // === 附件相关 ===
  choosePhoto() {
    const remaining = 9 - this.data.attachments.length;
    if (remaining <= 0) return;
    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      camera: 'back',
      success: (res) => {
        const newPhotos = res.tempFiles.map(f => ({ tempPath: f.tempFilePath, url: '', uploaded: false }));
        this.setData({ attachments: [...this.data.attachments, ...newPhotos] });
      },
    });
  },
  previewPhoto(e) {
    const idx = e.currentTarget.dataset.idx;
    const urls = this.data.attachments.map(a => a.tempPath || a.url);
    wx.previewImage({ current: urls[idx], urls });
  },
  deletePhoto(e) {
    const idx = e.currentTarget.dataset.idx;
    const attachments = [...this.data.attachments];
    const removed = attachments.splice(idx, 1)[0];
    // 清理临时文件
    if (removed.tempPath && !removed.uploaded) {
      try { wx.getFileSystemManager().unlink(removed.tempPath); } catch(e) { console.error('Error:', e); }
    }
    this.setData({ attachments });
  },

  // 上传所有附件，返回 URL 数组
  async uploadAttachments() {
    const urls = [];
    for (const att of this.data.attachments) {
      if (att.uploaded && att.url) {
        urls.push(att.url);
        continue;
      }
      try {
        const res = await new Promise((resolve, reject) => {
          wx.uploadFile({
            url: app.globalData.API_BASE + '/upload',
            filePath: att.tempPath,
            name: 'files',
            header: { Authorization: 'Bearer ' + wx.getStorageSync('token') },
            success: (r) => {
              const data = JSON.parse(r.data);
              if (data.code === 0 && data.data && data.data.length > 0) resolve(data.data[0]);
              else reject(new Error(data.message || '上传失败'));
            },
            fail: reject,
          });
        });
        urls.push(res);
      } catch (e) {
        console.error('附件上传失败:', e.message);
      }
    }
    return urls;
  },

  // 清理所有临时文件
  cleanupTempFiles() {
    this.data.attachments.forEach(att => {
      if (att.tempPath && !att.uploaded) {
        try { wx.getFileSystemManager().unlink(att.tempPath); } catch(e) { console.error('Error:', e); }
      }
    });
  },

  async saveDraft() {
    if (!this.data.title) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    wx.showLoading({ title: '保存中...' });
    try {
      const attachmentUrls = await this.uploadAttachments();
      await app.request({
        url: '/expenses', method: 'POST',
        data: { title: this.data.title, remark: this.data.remark, items: this.data.items, attachments: attachmentUrls },
      });
      wx.hideLoading();
      this.cleanupTempFiles();
      wx.showToast({ title: '已保存', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: e.message || '保存失败', icon: 'none' });
    }
  },
  async saveAndSubmit() {
    if (!this.data.title) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    if (this.data.items.some(i => !i.amount || Number(i.amount) <= 0)) { wx.showToast({ title: '请填写所有金额', icon: 'none' }); return; }
    wx.showLoading({ title: '提交中...' });
    try {
      const attachmentUrls = await this.uploadAttachments();
      const res = await app.request({
        url: '/expenses', method: 'POST',
        data: { title: this.data.title, remark: this.data.remark, items: this.data.items, attachments: attachmentUrls },
      });
      await app.request({ url: '/expenses/' + res.data.id + '/submit', method: 'POST' });
      wx.hideLoading();
      this.cleanupTempFiles();
      wx.showToast({ title: '已提交', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: e.message || '提交失败', icon: 'none' });
    }
  },
  onUnload() {
    this.cleanupTempFiles();
  },
});
