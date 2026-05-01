const app = getApp();
Page({
  data: {
    form: { code: '', name: '', type: '', categoryId: '', location: '', ipAddress: '', manufacturer: '', model: '', remark: '' },
    regions: [], childCategories: [], selectedRegion: '',
    regionNames: [], childNames: [],
    selectedRegionIdx: 0, selectedChildIdx: 0,
    submitting: false,
  },
  onLoad(options) {
    this.loadRegions();
    if (options.latitude && options.longitude) {
      this.setData({
        'form.latitude': options.latitude,
        'form.longitude': options.longitude,
      });
    }
  },
  async loadRegions() {
    try {
      const res = await app.request({ url: '/device-categories/regions' });
      this.setData({ regions: res.data || [], regionNames: (res.data || []).map(c => c.name) });
    } catch(e) { console.error('loadRegions error:', e); }
  },
  async onRegionChange(e) {
    const idx = e.detail.value;
    const region = this.data.regions[idx];
    this.setData({ selectedRegionIdx: idx, selectedRegion: region.id, 'form.categoryId': '', 'form.type': '' });
    try {
      const res = await app.request({ url: '/device-categories/projects/' + region.id });
      this.setData({ childCategories: res.data || [], childNames: (res.data || []).map(c => c.name), selectedChildIdx: 0 });
    } catch(e) { console.error('loadProjects error:', e); }
  },
  onChildChange(e) {
    const idx = e.detail.value;
    const child = this.data.childCategories[idx];
    this.setData({ selectedChildIdx: idx, 'form.categoryId': child.id, 'form.type': child.name });
  },
  onInput(e) { this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value }); },
  async handleSubmit() {
    const f = this.data.form;
    if (!f.code) { wx.showToast({ title: '请输入设备编号', icon: 'none' }); return; }
    if (!f.name) { wx.showToast({ title: '请输入设备名称', icon: 'none' }); return; }
    this.setData({ submitting: true });
    try {
      const data = { ...f };
      if (data.longitude) data.longitude = parseFloat(data.longitude);
      if (data.latitude) data.latitude = parseFloat(data.latitude);
      await app.request({ url: '/devices', method: 'POST', data: data });
      wx.showToast({ title: '创建成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch(err) { console.error('handleSubmit error:', err); } finally { this.setData({ submitting: false }); }
  },
});
