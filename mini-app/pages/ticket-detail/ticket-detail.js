// pages/ticket-detail/ticket-detail.js
const app = getApp();

const statusMap = {
  PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
  PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
};
const typeMap = {
  FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
  INSPECTION: '巡检', UPGRADE: '升级改造', OTHER: '其他',
};

Page({
  data: {
    userInfo: getApp().globalData.userInfo || {},
    ticket: null,
    loading: false,
    commentText: '',
    solutionText: '',
    completePhotos: [],
    completing: false,
    myId: '',
  },

  onLoad(options) {
    this.setData({ myId: app.globalData.userInfo?.id || '' });
    if (options.id) {
      this.ticketId = options.id;
      this.loadDetail();
    }
  },

  onShow() {
    if (this.ticketId) this.loadDetail();
  },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: `/tickets/${this.ticketId}` });
      const ticket = res.data;
      ticket.statusText = statusMap[ticket.status] || ticket.status;
      ticket.typeText = typeMap[ticket.type] || ticket.type;
      this.setData({ ticket });
    } catch (err) {
      // handled
    } finally {
      this.setData({ loading: false });
    }
  },

  // 开始处理
  async handleStart() {
    wx.showModal({
      title: '确认',
      content: '确认开始处理该工单？',
      success: async (res) => {
        if (res.confirm) {
          await app.request({ url: `/tickets/${this.ticketId}/start`, method: 'POST' });
          wx.showToast({ title: '已开始处理', icon: 'success' });
          if (this.data.ticket.type === 'NEW_BUILD') {
            wx.navigateTo({ url: '/pages/ticket-steps/ticket-steps?id=' + this.ticketId });
          } else {
            this.loadDetail();
          }
        }
      },
    });
  },

  // 显示完成弹窗
  showCompleteForm() {
    this.setData({ showCompleteModal: true, solutionText: '' });
  },

  hideCompleteForm() {
    this.setData({ showCompleteModal: false });
  },

  onSolutionInput(e) {
    this.setData({ solutionText: e.detail.value });
  },

  // 提交完成（含位置打卡）
  // complete modal photos
  takeCompletePhoto() {
    wx.chooseMedia({
      count: 9 - this.data.completePhotos.length,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: async (res) => {
        const p = [...this.data.completePhotos];
        for (const f of res.tempFiles) {
          const watermarked = await this.addWatermark(f.tempFilePath);
          p.push(watermarked);
        }
        this.setData({ completePhotos: p });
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
  removeCompletePhoto(e) {
    const p = [...this.data.completePhotos];
    p.splice(e.currentTarget.dataset.idx, 1);
    this.setData({ completePhotos: p });
  },
  previewCompletePhoto(e) {
    wx.previewImage({ urls: this.data.completePhotos, current: e.currentTarget.dataset.src });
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
            try { const d = JSON.parse(res.data); if (d.code === 0) resolve(d.data); else reject(new Error(d.message)); }
            catch(e) { reject(e); }
          },
          fail: (err) => reject(err),
        });
      });
      urls.push(...result);
    }
    return urls;
  },

  async handleComplete() {
    const { solutionText, completePhotos } = this.data;
    const app = getApp();
    if (!solutionText) { wx.showToast({ title: '请填写处理方案', icon: 'none' }); return; }
    if (completePhotos.length === 0) { wx.showToast({ title: '请先拍照', icon: 'none' }); return; }
    this.setData({ completing: true });
    try {
      const photoUrls = await this.uploadPhotos(completePhotos);
      wx.getLocation({
        type: 'gcj02',
        success: async (loc) => {
          try {
            await app.request({
              url: '/tickets/' + this.ticketId + '/complete',
              method: 'POST',
              data: { solution: solutionText, photos: photoUrls, longitude: loc.longitude, latitude: loc.latitude },
            });
            wx.showToast({ title: '已提交', icon: 'success' });
            this.loadDetail();
          } catch(e) { wx.showToast({ title: '提交失败', icon: 'none' }); }
        },
        fail: async () => {
          try {
            await app.request({
              url: '/tickets/' + this.ticketId + '/complete',
              method: 'POST',
              data: { solution: solutionText, photos: photoUrls },
            });
            wx.showToast({ title: '已提交', icon: 'success' });
            this.loadDetail();
          } catch(e) { wx.showToast({ title: '提交失败', icon: 'none' }); }
        },
      });
    } catch(e) { wx.showToast({ title: e.message || '上传失败', icon: 'none' }); }
    finally { this.setData({ completing: false }); }
  },

  // 评论
  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  async submitComment() {
    if (!this.data.commentText) return;
    await app.request({
      url: `/tickets/${this.ticketId}/comments`,
      method: 'POST',
      data: {
    userInfo: getApp().globalData.userInfo || {}, content: this.data.commentText },
    });
    this.setData({ commentText: '' });
    wx.showToast({ title: '评论成功', icon: 'success' });
    this.loadDetail();
  },

  goToSteps() {
    wx.navigateTo({ url: '/pages/ticket-steps/ticket-steps?id=' + this.data.ticket.id });
  },
});





