// pages/ticket-create/ticket-create.js
const app = getApp();

Page({
  data: {
    // 普通工单表单
    form: {
      title: '',
      type: 'FAULT_REPAIR',
      priority: 'NORMAL',
      deviceId: '',
      description: '',
    },
    // 搜索设备
    searchKeyword: '',
    searchResults: [],
    selectedDevice: null,
    showSearchPanel: false,

    typeOptions: [
      { value: 'FAULT_REPAIR', label: '故障维修' },
      { value: 'REGULAR_MAINT', label: '定期维护' },
      { value: 'EMERGENCY', label: '紧急抢修' },
      { value: 'INSPECTION', label: '巡检' },
      { value: 'UPGRADE', label: '升级改造' },
      { value: 'NEW_BUILD', label: '新建建设' },
      { value: 'OTHER', label: '其他' },
    ],
    priorityOptions: [
      { value: 'LOW', label: '低' },
      { value: 'NORMAL', label: '普通' },
      { value: 'HIGH', label: '高' },
      { value: 'URGENT', label: '紧急' },
    ],
    submitting: false,
  },

  // 设备搜索
  onSearchInput(e) {
    const kw = e.detail.value;
    this.setData({ searchKeyword: kw, showSearchPanel: true });
    if (kw.length >= 1) {
      this.searchDevices(kw);
    } else {
      this.setData({ searchResults: [] });
    }
  },

  async searchDevices(keyword) {
    try {
      const res = await app.request({ url: '/devices/search', data: { keyword } });
      this.setData({ searchResults: res.data || [] });
    } catch(e) {}
  },

  onSelectDevice(e) {
    const idx = e.currentTarget.dataset.idx;
    const device = this.data.searchResults[idx];
    this.setData({
      selectedDevice: device,
      'form.title': device.name,
      'form.deviceId': device.id,
      showSearchPanel: false,
      searchKeyword: device.name,
    });
  },

  clearDevice() {
    this.setData({
      selectedDevice: null,
      'form.deviceId': '',
      searchKeyword: '',
      searchResults: [],
    });
  },

  onTitleInput(e) {
    this.setData({ 'form.title': e.detail.value });
    // 同时搜索设备
    const kw = e.detail.value;
    if (kw.length >= 1) {
      this.setData({ showSearchPanel: true });
      this.searchDevices(kw);
    }
  },

  onTypeChange(e) {
    const type = this.data.typeOptions[e.detail.value].value;
    this.setData({ 'form.type': type });
  },

  onPriorityChange(e) {
    this.setData({ 'form.priority': this.data.priorityOptions[e.detail.value].value });
  },

  onDescInput(e) {
    this.setData({ 'form.description': e.detail.value });
  },

  // 隐藏搜索面板
  hideSearch() {
    setTimeout(() => this.setData({ showSearchPanel: false }), 200);
  },

  async handleSubmit() {
    const { title, description } = this.data.form;
    if (!title) { wx.showToast({ title: '请输入工单标题', icon: 'none' }); return; }
    if (!description) { wx.showToast({ title: '请输入问题描述', icon: 'none' }); return; }

    this.setData({ submitting: true });
    try {
      const res = await app.request({
        url: '/tickets',
        method: 'POST',
        data: this.data.form,
      });

      // 如果是新建建设工单，跳转到步骤处理页
      if (this.data.form.type === 'NEW_BUILD' && res.data?.id) {
        wx.redirectTo({ url: '/pages/ticket-steps/ticket-steps?id=' + res.data.id });
        return;
      }

      wx.showToast({ title: '创建成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (err) {
      // handled
    } finally {
      this.setData({ submitting: false });
    }
  },
});
