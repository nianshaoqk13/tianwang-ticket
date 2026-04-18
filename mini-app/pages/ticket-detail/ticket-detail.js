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
// 拍照上传（直接上传，无客户端水印）
  takeCompletePhoto() {
    wx.chooseMedia({
      count: 9 - this.data.completePhotos.length,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        const p = [...this.data.completePhotos];
        for (const f of res.tempFiles) {
          p.push(f.tempFilePath);
        }
        console.log('拍照成功，照片数:', p.length);
        this.setData({ completePhotos: p });
      },
      fail: (err) => {
        console.error('chooseMedia fail:', err);
        wx.showToast({ title: '拍照失败', icon: 'none' });
      },
    });
  },

   removeCompletePhoto(e) {
    const p = [...this.data.completePhotos];
    p.splice(e.currentTarget.dataset.idx, 1);
    this.setData({ completePhotos: p });
  },
  previewCompletePhoto(e) {
    wx.previewImage({ urls: this.data.completePhotos, current: e.currentTarget.dataset.src });
  },
  // 上传照片到服务器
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
            console.log('upload response[' + idx + ']:', res.statusCode, res.data);
            if (res.statusCode !== 201 && res.statusCode !== 200) {
              console.error('upload HTTP error:', res.statusCode, res.data);
              done++;
              if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('上传失败: HTTP ' + res.statusCode)); }
              return;
            }
            try {
              const d = JSON.parse(res.data);
              if (d.data && Array.isArray(d.data)) {
                urls.push(...d.data);
              } else if (d.code === 0 && d.data) {
                urls.push(...d.data);
              } else {
                console.error('upload unexpected format:', d);
              }
            } catch(e) {
              console.error('upload JSON parse error:', e, res.data);
            }
            done++;
            if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('照片上传失败')); }
          },
          fail: (err) => {
            console.error('upload fail[' + idx + ']:', JSON.stringify(err));
            done++;
            if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('网络错误，照片上传失败')); }
          },
        });
      });
    });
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
    } catch(e) { console.error('handleComplete error:', e); wx.showToast({ title: e.message || '操作失败', icon: 'none' }); }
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





