// pages/ticket-detail/ticket-detail.js
const app = getApp();

const statusMap = {
  PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
  PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
};
const typeMap = {
  FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
  INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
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
      const res = await app.request({ url: '/tickets/' + this.ticketId });
      const ticket = res.data;
      ticket.statusText = statusMap[ticket.status] || ticket.status;
      ticket.typeText = typeMap[ticket.type] || ticket.type;
      this.setData({ ticket });
    } catch (err) {} finally {
      this.setData({ loading: false });
    }
  },

  // ========== 水印绘制 ==========
  addWatermark(filePath) {
    return new Promise((resolve, reject) => {
      const query = wx.createSelectorQuery();
      query.select('#wm-canvas').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          resolve(filePath);
          return;
        }
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();
        img.onload = () => {
          const w = img.width;
          const h = img.height;
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);

          const now = new Date();
          const timeStr = now.getFullYear() + '-' +
            String(now.getMonth() + 1).padStart(2, '0') + '-' +
            String(now.getDate()).padStart(2, '0') + ' ' +
            String(now.getHours()).padStart(2, '0') + ':' +
            String(now.getMinutes()).padStart(2, '0') + ':' +
            String(now.getSeconds()).padStart(2, '0');
          const fontSize = Math.max(Math.round(w * 0.035), 20);
          const barH = fontSize * 2 * 1.6 + 24;

          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(0, h - barH, w, barH);
          ctx.fillStyle = '#ffffff';
          ctx.font = fontSize + 'px sans-serif';
          ctx.textBaseline = 'top';

          const padding = 20;
          let y = h - barH + 14;
          ctx.fillText('天网维护工单系统', padding, y);
          y += fontSize * 1.5;
          ctx.fillText(timeStr, padding, y);

          wx.canvasToTempFilePath({
            canvas: canvas, fileType: 'jpg', quality: 0.85,
            success: (r) => resolve(r.tempFilePath),
            fail: () => resolve(filePath),
          }, this);
        };
        img.onerror = () => resolve(filePath);
        img.src = filePath;
      });
    });
  },

  handleStart() {
    wx.showModal({
      title: '确认',
      content: '确认开始处理该工单？',
      success: async (res) => {
        if (res.confirm) {
          await app.request({ url: '/tickets/' + this.ticketId + '/start', method: 'POST' });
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

  showCompleteForm() {
    this.setData({ showCompleteModal: true, solutionText: '' });
  },

  hideCompleteForm() {
    this.setData({ showCompleteModal: false });
  },

  onSolutionInput(e) {
    this.setData({ solutionText: e.detail.value });
  },

  // 拍照加水印
  async takeCompletePhoto() {
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data.completePhotos.length,
        mediaType: ['image'],
        sourceType: ['camera'],
        camera: 'back',
      });
      const p = [...this.data.completePhotos];
      for (const f of res.tempFiles) {
        p.push(f.tempFilePath);
      }
      this.setData({ completePhotos: p });

      // 添加水印
      for (let i = 0; i < p.length; i++) {
        try {
          const watermarked = await this.addWatermark(p[i]);
          if (watermarked !== p[i]) p[i] = watermarked;
        } catch(err) {}
      }
      this.setData({ completePhotos: [...p] });
    } catch(err) {
      wx.showToast({ title: '拍照失败', icon: 'none' });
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

  uploadPhotos(filePaths) {
    return new Promise((resolve, reject) => {
      if (!filePaths || filePaths.length === 0) { resolve([]); return; }
      const urls = [];
      let done = 0;
      const total = filePaths.length;
      filePaths.forEach((fp, idx) => {
        wx.uploadFile({
          url: app.globalData.API_BASE + '/upload',
          filePath: fp,
          name: 'files',
          header: { Authorization: 'Bearer ' + app.globalData.token },
          success: (res) => {
            if (res.statusCode !== 201 && res.statusCode !== 200) {
              done++;
              if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('上传失败')); }
              return;
            }
            try {
              const d = JSON.parse(res.data);
              if (d.data && Array.isArray(d.data)) urls.push(...d.data);
              else if (d.code === 0 && d.data) urls.push(...d.data);
            } catch(e) {}
            done++;
            if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('照片上传失败')); }
          },
          fail: () => {
            done++;
            if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('网络错误')); }
          },
        });
      });
    });
  },

  async handleComplete() {
    const { solutionText, completePhotos } = this.data;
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
    } catch(e) { wx.showToast({ title: e.message || '操作失败', icon: 'none' }); }
    finally { this.setData({ completing: false }); }
  },

  // 评论 — 修复：之前把 userInfo 对象也发出去了
  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  async submitComment() {
    if (!this.data.commentText) return;
    await app.request({
      url: '/tickets/' + this.ticketId + '/comments',
      method: 'POST',
      data: { content: this.data.commentText },
    });
    this.setData({ commentText: '' });
    wx.showToast({ title: '评论成功', icon: 'success' });
    this.loadDetail();
  },

  goToSteps() {
    wx.navigateTo({ url: '/pages/ticket-steps/ticket-steps?id=' + this.data.ticket.id });
  },
});
