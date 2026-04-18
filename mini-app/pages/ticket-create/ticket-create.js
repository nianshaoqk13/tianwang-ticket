// pages/ticket-create/ticket-create.js
const app = getApp();

Page({
  data: {
    form: {
      title: '',
      type: 'FAULT_REPAIR',
      priority: 'NORMAL',
      deviceId: '',
      description: '',
    },
    searchKeyword: '',
    searchResults: [],
    selectedDevice: null,
    showSearchPanel: false,
    typeIndex: 0,
    priorityIndex: 1,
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
    photos: [],
    submitting: false,
  },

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
    // 自动填充设备基础资料到描述
    let desc = this.data.form.description || '';
    if (!desc && device) {
      const parts = [];
      if (device.location) parts.push('位置: ' + device.location);
      if (device.model) parts.push('型号: ' + device.model);
      if (device.ipAddress) parts.push('IP: ' + device.ipAddress);
      if (parts.length > 0) desc = '【设备信息】\n' + parts.join('\n') + '\n\n';
    }
    this.setData({
      selectedDevice: device,
      'form.title': device.name,
      'form.deviceId': device.id,
      'form.description': desc,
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
    const kw = e.detail.value;
    if (kw.length >= 1) {
      this.setData({ showSearchPanel: true });
      this.searchDevices(kw);
    }
  },

  onTypeChange(e) {
    const idx = e.detail.value;
    this.setData({ typeIndex: idx, 'form.type': this.data.typeOptions[idx].value });
  },

  onPriorityChange(e) {
    const idx = e.detail.value;
    this.setData({ priorityIndex: idx, 'form.priority': this.data.priorityOptions[idx].value });
  },

  onDescInput(e) {
    this.setData({ 'form.description': e.detail.value });
  },

  hideSearch() {
    setTimeout(() => this.setData({ showSearchPanel: false }), 200);
  },

  takePhoto() {
    wx.chooseMedia({
      count: 9 - this.data.photos.length,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        const p = [...this.data.photos];
        for (const f of res.tempFiles) {
          p.push(f.tempFilePath);
        }
        this.setData({ photos: p });
      },
      fail: () => {
        wx.showToast({ title: '拍照失败', icon: 'none' });
      },
    });
  },

  removePhoto(e) {
    const idx = e.currentTarget.dataset.idx;
    const photos = [...this.data.photos];
    photos.splice(idx, 1);
    this.setData({ photos });
  },

  previewImage(e) {
    wx.previewImage({ urls: this.data.photos, current: e.currentTarget.dataset.src });
  },

  async uploadPhotos(filePaths) {
    const urls = [];
    for (const fp of filePaths) {
      const result = await new Promise((resolve, reject) => {
        wx.uploadFile({
          url: app.globalData.API_BASE + '/upload',
          filePath: fp,
          name: 'files',
          header: { Authorization: 'Bearer ' + app.globalData.token },
          success: (res) => {
            try {
              const data = JSON.parse(res.data);
              if (data.code === 0) resolve(data.data);
              else reject(new Error(data.message || 'upload failed'));
            } catch(e) { reject(e); }
          },
          fail: (err) => reject(err),
        });
      });
      urls.push(...result);
    }
    return urls;
  },

  async handleSubmit() {
    const { title, description } = this.data.form;
    if (!title) { wx.showToast({ title: '请输入工单标题', icon: 'none' }); return; }
    if (!description) { wx.showToast({ title: '请输入问题描述', icon: 'none' }); return; }

    this.setData({ submitting: true });
    try {
      let photoUrls = [];
      if (this.data.photos.length > 0) {
        photoUrls = await this.uploadPhotos(this.data.photos);
      }
      const res = await app.request({
        url: '/tickets',
        method: 'POST',
        data: { ...this.data.form, photos: photoUrls },
      });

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
