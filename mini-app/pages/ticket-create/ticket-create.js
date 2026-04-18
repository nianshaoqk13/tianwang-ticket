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
    photos: [],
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

  // 拍照
  takePhoto() {
    wx.chooseMedia({
      count: 9 - this.data.photos.length,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: async (res) => {
        const newPhotos = [...this.data.photos];
        for (const f of res.tempFiles) {
          const watermarked = await this.addWatermark(f.tempFilePath);
          newPhotos.push(watermarked);
        }
        this.setData({ photos: newPhotos });
      },
    });
  },

// 给图片加水印（Canvas 2D 版本）
  addWatermark(tempFilePath) {
    return new Promise((resolve) => {
      wx.getImageInfo({
        src: tempFilePath,
        success: (imgInfo) => {
          const query = wx.createSelectorQuery();
          query.select('#watermark-canvas').fields({ node: true, size: true }).exec((res) => {
            if (!res || !res[0] || !res[0].node) {
              console.warn('Canvas not found, returning original');
              resolve(tempFilePath);
              return;
            }
            const canvas = res[0].node;
            const ctx = canvas.getContext('2d');
            const w = imgInfo.width;
            const h = imgInfo.height;
            canvas.width = w;
            canvas.height = h;

            const img = canvas.createImage();
            img.onload = () => {
              ctx.drawImage(img, 0, 0, w, h);
              const now = new Date();
              const timeStr = now.getFullYear() + '-' +
                String(now.getMonth() + 1).padStart(2, '0') + '-' +
                String(now.getDate()).padStart(2, '0') + ' ' +
                String(now.getHours()).padStart(2, '0') + ':' +
                String(now.getMinutes()).padStart(2, '0') + ':' +
                String(now.getSeconds()).padStart(2, '0');

              wx.getLocation({
                type: 'gcj02',
                success: (loc) => { this.drawWatermark(ctx, w, h, timeStr, loc.latitude, loc.longitude); },
                fail: () => { this.drawWatermark(ctx, w, h, timeStr); },
                complete: () => {
                  wx.canvasToTempFilePath({
                    canvas: canvas,
                    fileType: 'jpg',
                    quality: 0.8,
                    success: (r) => resolve(r.tempFilePath),
                    fail: (e) => { console.warn('canvasToTempFilePath fail:', e); resolve(tempFilePath); },
                  });
                },
              });
            };
            img.onerror = (e) => { console.warn('Image load error:', e); resolve(tempFilePath); };
            img.src = tempFilePath;
          });
        },
        fail: (e) => { console.warn('getImageInfo fail:', e); resolve(tempFilePath); },
      });
    });
  },

  drawWatermark(ctx, w, h, timeStr, lat, lng) {
    const fontSize = Math.max(Math.round(w * 0.035), 24);
    const lines = lat ? 3 : 2;
    const barH = fontSize * lines * 1.6 + 20;

    // 半透明黑色背景条
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, h - barH, w, barH);

    // 白色文字
    ctx.fillStyle = '#ffffff';
    ctx.font = fontSize + 'px sans-serif';
    ctx.textBaseline = 'top';

    const padding = 20;
    let y = h - barH + 15;
    ctx.fillText('天网维护工单系统', padding, y);
    y += fontSize * 1.5;
    ctx.fillText(timeStr, padding, y);
    if (lat && lng) {
      y += fontSize * 1.5;
      ctx.fillText('位置: ' + lat.toFixed(6) + ', ' + lng.toFixed(6), padding, y);
    }
  },


  drawWatermark(ctx, w, h, timeStr, lat, lng) {
    const fontSize = Math.max(w * 0.035, 24);
    const lines = lat ? 3 : 2;
    const barH = fontSize * lines * 1.6 + 20;
    ctx.setFillStyle('rgba(0,0,0,0.4)');
    ctx.fillRect(0, h - barH, w, barH);
    ctx.setFillStyle('#ffffff');
    ctx.setFontSize(fontSize);
    const padding = 20;
    let y = h - barH + fontSize + 15;
    ctx.fillText('\u5929\u7f51\u7ef4\u62a4\u5de5\u5355\u7cfb\u7edf', padding, y);
    y += fontSize * 1.5;
    ctx.fillText(timeStr, padding, y);
    if (lat && lng) {
      y += fontSize * 1.5;
      ctx.fillText('\u4f4d\u7f6e: ' + lat.toFixed(6) + ', ' + lng.toFixed(6), padding, y);
    }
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

  // upload photos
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


