const app = getApp();
Page({
  data: {
    regions: [],
    selectedRegion: null,
    projects: [],
    loading: false,
    showAdd: false,
    addName: '',
    addType: 'region',
  },

  onShow() { this.loadRegions(); },

  async loadRegions() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/device-categories/regions' });
      const regions = res.data || [];
      this.setData({ regions });
      if (regions.length > 0 && !this.data.selectedRegion) {
        this.selectRegion(regions[0]);
      } else if (this.data.selectedRegion) {
        this.loadProjects(this.data.selectedRegion.id);
      }
    } catch(e) { console.error('loadRegions error:', e); } finally { this.setData({ loading: false }); }
  },

  async selectRegion(region) {
    this.setData({ selectedRegion: region });
    await this.loadProjects(region.id);
  },

  onRegionTap(e) {
    const idx = e.currentTarget.dataset.idx;
    this.selectRegion(this.data.regions[idx]);
  },

  async loadProjects(regionId) {
    try {
      const res = await app.request({ url: '/device-categories/projects/' + regionId });
      this.setData({ projects: res.data || [] });
    } catch(e) { console.error('loadProjects error:', e); }
  },

  onAddRegion() { this.setData({ showAdd: true, addType: 'region', addName: '' }); },

  onAddProject() {
    if (!this.data.selectedRegion) { wx.showToast({ title: '请先选择区域', icon: 'none' }); return; }
    this.setData({ showAdd: true, addType: 'project', addName: '' });
  },

  onAddInput(e) { this.setData({ addName: e.detail.value }); },
  onAddCancel() { this.setData({ showAdd: false, addName: '' }); },

  async onAddConfirm() {
    const name = this.data.addName.trim();
    if (!name) { wx.showToast({ title: '请输入名称', icon: 'none' }); return; }
    try {
      const data = { name };
      if (this.data.addType === 'project') data.parentId = this.data.selectedRegion.id;
      await app.request({ url: '/device-categories', method: 'POST', data });
      wx.showToast({ title: '添加成功', icon: 'success' });
      this.setData({ showAdd: false, addName: '' });
      this.loadRegions();
    } catch(e) { console.error('onAddConfirm error:', e); }
  },

  async onDelete(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    wx.showModal({
      title: '确认删除', content: '确定删除「' + name + '」？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({ url: '/device-categories/' + id, method: 'DELETE' });
          wx.showToast({ title: '已删除', icon: 'success' });
          this.loadRegions();
        } catch(e) { console.error('onDelete error:', e); }
      },
    });
  },
});