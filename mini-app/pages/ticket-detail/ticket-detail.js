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
    ticket: null,
    loading: false,
    solutionText: '',
    completePhotos: [],
    completing: false,
    usedParts: [],
    myStock: [],
    filteredStock: [],
    selectedParts: [],
    showParts: false,
    partsKeyword: '',
    partsRemark: '',
    
    myId: '',
    userInfo: null,
    solutionOptions: [],
    solutionDisplayOptions: [],
    solutionIndex: -1,
    showCustomSolution: false,
    customSolution: '',
    helpNeeded: false,
    helpReason: '',
    showHelpModal: false,
    helpInputReason: '',
    helpers: [],
    stepIconList: [
      { icon: '🏗️', label: '基础' },
      { icon: '🔌', label: '放线' },
      { icon: '📡', label: '立杆' },
      { icon: '📹', label: '安装调试' },
    ],
  },

  onLoad(options) {
    this.setData({ myId: app.globalData.userInfo?.id || '', userInfo: app.globalData.userInfo || {} });
    this._requestCameraAuth();
    // Load Chinese font for canvas watermark

    this.loadSolutions();
    if (options.id) {
      this.ticketId = options.id;
      const saved = this._loadSavedCompletePhotos();
      if (saved) this.setData({ completePhotos: saved });
      this.loadDetail();
    }
  },

  onUnload() {
    this._cleanAllTempFiles();
  },

  onShow() {
    // 确保 userInfo 始终可用（切换 tab 后可能丢失）
    const userInfo = app.globalData.userInfo || {};
    if (!this.data.userInfo || this.data.userInfo.id !== userInfo.id) {
      this.setData({ userInfo, myId: userInfo.id || '' });
    }
    if (this.ticketId) this.loadDetail();
  },

  _requestCameraAuth() {
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.camera'] === false) {
          wx.showModal({
            title: '需要相机权限',
            content: '拍照功能需要使用相机，请在设置中开启',
            confirmText: '去设置',
            success: (r) => { if (r.confirm) wx.openSetting(); },
          });
        }
      },
    });
  },

  // 预加载位置信息
  _cachedWmInfo: null,
  _loadingLocation: false,

  _loadLocationInfo(deviceName) {
    if (this._loadingLocation) return;
    this._loadingLocation = true;

    const userInfo = app.globalData.userInfo || {};
    const baseInfo = {
      deviceName: deviceName || '',
      userName: userInfo.realName || '',
    };

    const doLocation = () => {
      wx.getLocation({
        type: 'gcj02',
        success: (loc) => {
          baseInfo.latitude = loc.latitude;
          baseInfo.longitude = loc.longitude;
          wx.request({
            url: app.globalData.API_BASE + '/location/reverse-geocode',
            data: { longitude: loc.longitude, latitude: loc.latitude },
            success: (res) => {
              if (res.data && res.data.code === 0 && res.data.data) {
                baseInfo.locationName = res.data.data.address || '';
              }
              this._cachedWmInfo = baseInfo;
              this._loadingLocation = false;
            },
            fail: () => {
              this._cachedWmInfo = baseInfo;
              this._loadingLocation = false;
            },
          });
        },
        fail: () => {
          this._cachedWmInfo = baseInfo;
          this._loadingLocation = false;
        },
      });
    };

    wx.authorize({
      scope: 'scope.userLocation',
      success: () => { doLocation(); },
      fail: () => {
        this._cachedWmInfo = baseInfo;
        this._loadingLocation = false;
      },
    });
  },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/tickets/' + this.ticketId });
      const ticket = res.data;
      ticket.statusText = statusMap[ticket.status] || ticket.status;
      ticket.typeText = typeMap[ticket.type] || ticket.type;
      const cls = (ticket.status || '').toLowerCase().replace(/_/g, '-');
      ticket.statusClass = 'status-bg-' + cls;

      // 照片附件
      if (!Array.isArray(ticket.attachments)) ticket.attachments = [];
      ticket.attachmentUrls = ticket.attachments.map(a => a.filePath && a.filePath.startsWith('http') ? a.filePath : (app.globalData.API_BASE.replace('/api','') + (a.filePath || '')));

      // 修复: step1Photos/step2Photos/step3Photos 可能是 JSON 字符串
      ['step1Photos', 'step2Photos', 'step3Photos', 'step4Photos'].forEach(field => {
        if (ticket[field] && typeof ticket[field] === 'string') {
          try { ticket[field] = JSON.parse(ticket[field]); } catch(e) { ticket[field] = []; }
        }
        if (!Array.isArray(ticket[field])) ticket[field] = [];
      });

      // Prefix device photo URLs before setData
      if (ticket.device) {
        const BASE = app.globalData.API_BASE.replace('/api', '');
        if (ticket.device.referencePhoto && !ticket.device.referencePhoto.startsWith('http')) ticket.device.referencePhoto = BASE + ticket.device.referencePhoto;
        if (ticket.device.powerPhoto && !ticket.device.powerPhoto.startsWith('http')) ticket.device.powerPhoto = BASE + ticket.device.powerPhoto;
      }
      this.setData({ ticket });
      const devName = ticket.device ? (ticket.device.name || ticket.device.code || '') : '';
      this._loadLocationInfo(devName);
      this.loadUsedParts();
    } catch (err) { console.error('loadDetail error:', err); } finally {
      this.setData({ loading: false });
    }
  },

  // ========== 水印绘制（详细信息版） ==========
  addWatermark(filePath) {
    return new Promise((resolve) => {
      const query = wx.createSelectorQuery();
      query.select('#wm-canvas').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          console.warn('[WM] Canvas node not found');
          resolve(filePath);
          return;
        }

        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();

        img.onload = () => {
          try {
            const MAX_SIZE = 1280;
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > MAX_SIZE || h > MAX_SIZE) {
              const scale = MAX_SIZE / Math.max(w, h);
              w = Math.round(w * scale);
              h = Math.round(h * scale);
            }

            if (w < 10 || h < 10) { console.warn('[WM] Image too small:', w, h); resolve(filePath); return; }
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);

            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const timeStr = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

            const trunc = (s, max) => (s && s.length > max) ? s.substring(0, max) + '..' : (s || '');
            const info = this._cachedWmInfo || {};
            const lines = [
              '设备名称: ' + (trunc(info.deviceName, 20) || '—'),
              '时间: ' + timeStr,
              '经纬度: ' + (info.latitude ? info.latitude.toFixed(6) + ', ' + info.longitude.toFixed(6) : '—'),
              '地址: ' + (trunc(info.locationName, 20) || '—'),
              '操作人: ' + (trunc(info.userName, 10) || '—'),
            ];
            const fontSize = Math.max(Math.round(w * 0.028), 14);
            const barH = Math.round(fontSize * (lines.length + 1) * 1.4 + 20);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, h - barH, w, barH);

            ctx.fillStyle = '#ffffff';
            ctx.font = fontSize + 'px sans-serif';
            ctx.textBaseline = 'top';

            const padding = Math.round(fontSize * 0.8);
            let y = h - barH + Math.round(fontSize * 0.6);
            for (let line of lines) { if (typeof line !== 'string') line = String(line);
              ctx.fillText(line, padding, y);
              y += Math.round(fontSize * 1.4);
            }

            wx.canvasToTempFilePath({
              canvas: canvas, fileType: 'jpg', quality: 0.85,
              success: (r) => { resolve(r.tempFilePath); },
              fail: (err) => { console.error('[WM] 导出失败:', JSON.stringify(err)); resolve(filePath); },
            }, this);
          } catch (e) {
            console.error('[WM] 绘制异常:', e.message);
            resolve(filePath);
          }
        };

        img.onerror = () => {
          console.error('[WM] 图片加载失败:', filePath);
          resolve(filePath);
        };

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
          try {
            await app.request({ url: '/tickets/' + this.ticketId + '/start', method: 'POST' });
            wx.showToast({ title: '已开始处理', icon: 'success' });
            if (this.data.ticket.type === 'NEW_BUILD') {
              wx.navigateTo({ url: '/pages/ticket-steps/ticket-steps?id=' + this.ticketId });
            } else {
              this.loadDetail();
            }
          } catch (e) {
            wx.showToast({ title: e.message || '操作失败', icon: 'none' });
          }
        }
      },
    });
  },

  loadSolutions() {
    app.request({ url: '/solutions' }).then(res => {
      const items = res.data || [];
      const catEmoji = { link: '🔗', power: '⚡', device: '📹', other: '📋' };
      const catName = { link: '链路问题', power: '电力问题', device: '设备故障', other: '其他' };
      const grouped = {};
      items.forEach(t => {
        const cat = t.category || 'other';
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(t.name);
      });
      // Build selectable options (no __category__ separators)
      const displayNames = [];
      const valueNames = [];
      Object.keys(grouped).forEach(cat => {
        const emoji = catEmoji[cat] || '📋';
        const label = catName[cat] || cat;
        grouped[cat].forEach(name => {
          displayNames.push(emoji + ' [' + label + '] ' + name);
          valueNames.push(name);
        });
      });
      displayNames.push('📝 其他（请填写）');
      valueNames.push('其他（请填写）');
      this.setData({ solutionOptions: valueNames, solutionDisplayOptions: displayNames });
    }).catch(() => {
      this.setData({
        solutionOptions: ['无电-空开跳闸', '无电-线路断开', '链路问题-已修复', '其他（请填写）'],
        solutionDisplayOptions: ['⚡ [电力问题] 无电-空开跳闸', '⚡ [电力问题] 无电-线路断开', '🔗 [链路问题] 链路问题-已修复', '📝 其他（请填写）'],
      });
    });
  },

  onSolutionInput(e) {
    this.setData({ solutionText: e.detail.value });
  },

  async takeCompletePhoto() {
    const remain = 9 - this.data.completePhotos.length;
    if (remain <= 0) {
      wx.showToast({ title: '最多9张', icon: 'none' });
      return;
    }
    try {
      const res = await wx.chooseMedia({
        count: remain,
        mediaType: ['image'],
        sourceType: ['camera'],
        camera: 'back',
      });

      let photos = [...this.data.completePhotos];
      const baseIdx = photos.length;

      for (const f of res.tempFiles) {
        photos.push(f.tempFilePath);
      }
      this.setData({ completePhotos: photos });

      for (let i = baseIdx; i < photos.length; i++) {
        try {
          const wm = await this.addWatermark(photos[i]);
          if (wm !== photos[i]) {
            photos[i] = wm;
          }
        } catch (err) {
          console.warn('[WM] 第' + (i + 1) + '张水印失败:', err.message);
        }
      }
      this.setData({ completePhotos: [...photos] });
      this._saveCompletePhotos();
    } catch (err) {
      if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
        wx.showToast({ title: '拍照失败', icon: 'none' });
      }
    }
  },

  // 清理临时文件
  _cleanTempFile(path) {
    if (!path) return;
    try { wx.getFileSystemManager().unlink({ filePath: path, fail: () => {} }); } catch(e) { console.error('Error:', e); }
  },
  _cleanAllTempFiles() {
    for (const p of (this.data.completePhotos || [])) this._cleanTempFile(p);
    try { wx.removeStorageSync('pending_complete_' + this.ticketId); } catch(e) { console.error('Error:', e); }
  },
  _saveCompletePhotos() {
    try { wx.setStorageSync('pending_complete_' + this.ticketId, this.data.completePhotos); } catch(e) { console.error('Error:', e); }
  },
  _loadSavedCompletePhotos() {
    try {
      const saved = wx.getStorageSync('pending_complete_' + this.ticketId);
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch(e) { console.error('Error:', e); }
    return null;
  },

  // 标注照片
  annotatePhoto(e) {
    const idx = e.currentTarget.dataset.idx;
    const photos = this.data.completePhotos || [];
    if (!photos || idx >= photos.length) return;
    const src = photos[idx];
    const self = this;
    getApp().globalData._annotateCallback = function(newPath, photoIdx) {
      const arr = [...(self.data.completePhotos || [])];
      if (photoIdx >= 0 && photoIdx < arr.length) {
        arr[photoIdx] = newPath;
        self.setData({ completePhotos: arr });
      }
    };
    wx.navigateTo({
      url: '/pages/photo-annotate/photo-annotate?src=' + encodeURIComponent(src) + '&idx=' + idx
    });
  },

  removeCompletePhoto(e) {
    const p = [...this.data.completePhotos];
    const removed = p.splice(e.currentTarget.dataset.idx, 1)[0];
    this.setData({ completePhotos: p });
    this._cleanTempFile(removed);
    this._saveCompletePhotos();
  },

  previewCompletePhoto(e) {
    wx.previewImage({ urls: this.data.completePhotos, current: e.currentTarget.dataset.src });
  },

  // 预览工单附件照片
  previewImage(e) {
    var urls = e.currentTarget.dataset.urls || [];
    var current = e.currentTarget.dataset.current || 0;
    if (typeof current === 'number' && urls.length > 0) {
      wx.previewImage({ urls: urls, current: urls[current] || urls[0] });
    } else if (typeof current === 'string') {
      wx.previewImage({ urls: urls, current: current });
    } else if (urls.length > 0) {
      wx.previewImage({ urls: urls, current: urls[0] });
    }
  },

  uploadPhotos(filePaths) {
    return new Promise((resolve, reject) => {
      if (!filePaths || filePaths.length === 0) { resolve([]); return; }
      const urls = [];
      let done = 0;
      const total = filePaths.length;
      filePaths.forEach((fp) => {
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
            } catch(e) { console.error('Error:', e); }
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
    // 构建处理方案
    let finalSolution = '';
    if (this.data.solutionIndex < 0) {
      wx.showToast({ title: '请选择处理方案', icon: 'none' }); return;
    }
    const selected = this.data.solutionOptions[this.data.solutionIndex];
    if (selected.includes('其他')) {
      if (!this.data.customSolution) {
        wx.showToast({ title: '请填写自定义方案', icon: 'none' }); return;
      }
      finalSolution = this.data.customSolution;
    } else {
      finalSolution = selected;
    }

    const { completePhotos } = this.data;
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
              data: { solution: finalSolution, photos: photoUrls, longitude: loc.longitude, latitude: loc.latitude },
            });
            wx.showToast({ title: '已提交', icon: 'success' });
            this._cleanAllTempFiles();
            this.loadDetail();
          } catch(e) { wx.showToast({ title: '提交失败', icon: 'none' }); }
        },
        fail: async () => {
          try {
            await app.request({
              url: '/tickets/' + this.ticketId + '/complete',
              method: 'POST',
              data: { solution: finalSolution, photos: photoUrls },
            });
            wx.showToast({ title: '已提交', icon: 'success' });
            this._cleanAllTempFiles();
            this.loadDetail();
          } catch(e) { wx.showToast({ title: '提交失败', icon: 'none' }); }
        },
      });
    } catch(e) { wx.showToast({ title: e.message || '操作失败', icon: 'none' }); }
    finally { this.setData({ completing: false }); }
  },

  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  handleClaim() {
    wx.showModal({
      title: '确认接单',
      content: '确认要接取此工单？接单后需由你处理完成。',
      success: async (res) => {
        if (res.confirm) {
          try {
            await app.request({ url: '/tickets/' + this.ticketId + '/claim', method: 'POST' });
            wx.showToast({ title: '接单成功', icon: 'success' });
            this.loadDetail();
          } catch (e) {
            wx.showToast({ title: e.message || '接单失败', icon: 'none' });
          }
        }
      },
    });
  },

  onSolutionChange(e) {
    let idx = e.detail.value;
    const val = this.data.solutionOptions[idx] || '';
    // Skip category separators
    if (val === '__category__') {
      idx = idx + 1;
      if (idx >= this.data.solutionOptions.length) idx = this.data.solutionOptions.length - 1;
    }
    const selected = this.data.solutionOptions[idx] || '';
    const isCustom = selected.includes('其他');
    this.setData({
      solutionIndex: idx,
      showCustomSolution: isCustom,
      customSolution: '',
    });
  },

  onCustomSolutionInput(e) {
    this.setData({ customSolution: e.detail.value });
  },

  async goToSteps() {
    const ticket = this.data.ticket;
    // Auto-start if still ASSIGNED (NEW_BUILD tickets skip the "start" step)
    if (ticket.status === 'ASSIGNED') {
      try {
        await app.request({ url: '/tickets/' + ticket.id + '/start', method: 'POST' });
      } catch (e) {
        wx.showToast({ title: e.message || '无权操作此工单', icon: 'none' });
        return;
      }
    }
    wx.navigateTo({ url: '/pages/ticket-steps/ticket-steps?id=' + ticket.id });
  },

  previewDevicePhoto(e) {
    const url = e.currentTarget.dataset.url;
    if (url) wx.previewImage({ urls: [url], current: url });
  },
  goDeviceDetail() {
    if (this.data.ticket.device && this.data.ticket.device.id) {
      wx.navigateTo({ url: '/pages/device-detail/device-detail?id=' + this.data.ticket.device.id });
    }
  },
  navigateToDevice() {
    const d = this.data.ticket && this.data.ticket.device;
    if (!d || !d.latitude || !d.longitude) {
      wx.showToast({ title: '该设备无坐标', icon: 'none' });
      return;
    }
    wx.openLocation({
      latitude: Number(d.latitude),
      longitude: Number(d.longitude),
      name: d.name || d.code || '设备位置',
      scale: 18,
    });
  },

  // WXML method aliases
  claimTicket() { return this.handleClaim(); },
  startTicket() { return this.handleStart(); },
  showAssign() {
    wx.showActionSheet({
      itemList: ['林鹏', '符浩'],
      success: async (res) => {
        const persons = ['林鹏', '符浩'];
        const name = persons[res.tapIndex];
        // Get user ID by name
        let userId = '';
        if (name === '林鹏') userId = '434bdcdb-d1f4-4512-9203-00d42177a9d0';
        if (name === '符浩') userId = 'aa62bac0-30e3-4e06-9881-340248455f4d';
        try {
          await app.request({
            url: '/tickets/' + this.ticketId + '/assign',
            method: 'POST',
            data: { assigneeId: userId },
          });
          wx.showToast({ title: '已指派给' + name, icon: 'success' });
          this.loadDetail();
        } catch (e) {
          wx.showToast({ title: '指派失败', icon: 'none' });
        }
      },
    });
  },

  // ===== 请求协助 =====
  requestHelp() {
    this.setData({ showHelpModal: true, helpInputReason: '' });
  },

  cancelHelpRequest() {
    wx.showModal({
      title: '取消协助',
      content: '确认取消协助请求？',
      success: (res) => {
        if (res.confirm) {
          app.request({ url: '/tickets/' + this.ticketId + '/cancel-help', method: 'POST' }).then(() => {
            wx.showToast({ title: '已取消' });
            this.loadDetail();
          });
        }
      }
    });
  },

  cancelHelpModal() {
    this.setData({ showHelpModal: false });
  },

  onModalTap() {},

  onHelpReasonInput(e) {
    this.setData({ helpInputReason: e.detail.value });
  },

  async confirmRequestHelp() {
    const reason = (this.data.helpInputReason || '').trim();
    if (!reason) { wx.showToast({ title: '请填写协助原因', icon: 'none' }); return; }
    try {
      await app.request({ url: '/tickets/' + this.ticketId + '/request-help', method: 'POST', data: { reason } });
      wx.showToast({ title: '已请求协助' });
      this.setData({ showHelpModal: false });
      this.loadDetail();
    } catch(e) {
      wx.showToast({ title: '请求失败', icon: 'none' });
    }
  },

  // ===== 备件使用 =====
  async loadUsedParts() {
    if (!this.ticketId) return;
    try {
      const res = await app.request({ url: '/inventory/transactions', data: { ticketId: this.ticketId, pageSize: 100 } });
      const parts = (res.data?.list || [])
        .filter(t => t.type === 'USE' || t.type === 'OUTBOUND')
        .map(t => ({
          id: t.id,
          name: t.item?.name || '未知',
          unit: t.item?.unit || '',
          quantity: t.quantity,
          remark: t.remark,
          date: t.createdAt,
        }));
      this.setData({ usedParts: parts });
    } catch(e) { console.error('loadUsedParts error:', e); }
  },

  async showPartsPicker() {
    try {
      const res = await app.request({ url: '/inventory/my-stock' });
      const stock = (res.data || []).filter(i => i.quantity > 0).map(i => ({
        itemId: i.itemId,
        name: i.item.name,
        code: i.item.code,
        unit: i.item.unit || '个',
        quantity: i.quantity,
      }));
      this.setData({ myStock: stock, filteredStock: stock, selectedParts: [], partsKeyword: '', showParts: true });
    } catch(e) {
      wx.showToast({ title: '加载库存失败', icon: 'none' });
    }
  },

  hidePartsPicker() {
    this.setData({ showParts: false });
  },

  onPartsRemarkInput(e) {
    this.setData({ partsRemark: e.detail.value });
  },

  noop() {},

  // 搜索备件
  onPartsSearch(e) {
    const kw = (e.detail.value || '').toLowerCase();
    this.setData({ partsKeyword: kw });
    this._filterStock();
  },

  clearPartsSearch() {
    this.setData({ partsKeyword: '' });
    this._filterStock();
  },

  _filterStock() {
    const kw = this.data.partsKeyword;
    const selectedIds = this.data.selectedParts.map(p => p.itemId);
    if (!kw) {
      // Show all items not yet selected
      this.setData({ filteredStock: this.data.myStock.filter(i => !selectedIds.includes(i.itemId)) });
    } else {
      this.setData({
        filteredStock: this.data.myStock.filter(i =>
          !selectedIds.includes(i.itemId) &&
          (i.name.toLowerCase().includes(kw) || i.code.toLowerCase().includes(kw))
        ),
      });
    }
  },

  // 添加备件到已选列表
  addPartToSelected(e) {
    const idx = e.currentTarget.dataset.idx;
    const item = this.data.filteredStock[idx];
    if (!item) return;
    const selectedParts = [...this.data.selectedParts, {
      itemId: item.itemId, name: item.name, code: item.code,
      unit: item.unit, maxQty: item.quantity, useQty: 1,
    }];
    this.setData({ selectedParts });
    this._filterStock();
  },

  // 移除已选备件
  removeSelectedPart(e) {
    const idx = e.currentTarget.dataset.idx;
    const selectedParts = [...this.data.selectedParts];
    selectedParts.splice(idx, 1);
    this.setData({ selectedParts });
    this._filterStock();
  },

  // 数量调整
  increasePartQty(e) {
    const idx = e.currentTarget.dataset.idx;
    const selectedParts = [...this.data.selectedParts];
    if (selectedParts[idx].useQty < selectedParts[idx].maxQty) {
      selectedParts[idx].useQty++;
      this.setData({ selectedParts });
    }
  },

  decreasePartQty(e) {
    const idx = e.currentTarget.dataset.idx;
    const selectedParts = [...this.data.selectedParts];
    if (selectedParts[idx].useQty > 1) {
      selectedParts[idx].useQty--;
      this.setData({ selectedParts });
    }
  },

  onSelectedQtyChange(e) {
    const idx = e.currentTarget.dataset.idx;
    const val = Math.max(1, Math.min(Number(e.detail.value) || 1, this.data.selectedParts[idx].maxQty));
    const selectedParts = [...this.data.selectedParts];
    selectedParts[idx].useQty = val;
    this.setData({ selectedParts });
  },

  async submitUseParts() {
    const items = this.data.selectedParts.filter(i => i.useQty > 0);
    if (items.length === 0) {
      wx.showToast({ title: '请先添加并填写使用数量', icon: 'none' });
      return;
    }
    for (const item of items) {
      if (item.useQty > item.maxQty) {
        wx.showToast({ title: item.name + ' 数量超出库存', icon: 'none' });
        return;
      }
    }
    wx.showLoading({ title: '提交中...' });
    try {
      for (const item of items) {
        await app.request({
          url: '/inventory/use-from-stock',
          method: 'POST',
          data: { itemId: item.itemId, quantity: item.useQty, ticketId: this.ticketId, remark: this.data.partsRemark || '工单使用' },
        });
      }
      wx.hideLoading();
      wx.showToast({ title: '已记录 ' + items.length + ' 种备件', icon: 'success' });
      this.setData({ showParts: false, partsRemark: '', selectedParts: [], partsKeyword: '' });
      this.loadUsedParts();
    } catch(e) {
      wx.hideLoading();
      wx.showToast({ title: e.message || '提交失败', icon: 'none' });
    }
  },

});