// pages/ticket-steps/ticket-steps.js
const app = getApp();

Page({
  data: {
    ticketId: '',
    ticket: null,
    currentStep: 1,
    loading: true,
    submitting: false,

    step1Status: 'completed',
    step1TypeLabel: '基础完成',
    step1Remark: '',
    step1Photos: [],
    step1BracketLength1: '',
    step1BracketLength2: '',
    step1BracketLength3: '',
    step1FlangeType: '',
    step1BoxDirection: '',
    step1PoleCircumference: '',
    step1TypeOptions: ['基础完成', '壁挂', '抱杆'],
    flangeTypeOptions: ['球机法兰', '90度双法兰', '180度双法兰', '270度三法兰'],
    boxDirectionOptions: ['90度', '180度'],
    step2PowerTypeIdx: 0,

    step2CableMeters: '',
    step2PowerType: '',
    step2MeterNo: '',
    step2ContactName: '',
    step2ContactPhone: '',
    step2Remark: '',
    step2Photos: [],
    powerTypeOptions: [
      { value: 'open_meter', label: '开表' },
      { value: 'negotiate', label: '协商用电' },
      { value: 'other', label: '其他' },
    ],

    step3Status: 'completed',
    poleType: 'completed',
    poleTypeOptions: ['立杆完成', '抱杆', '壁挂'],
    poleTypeLabel: '立杆完成',
    step3PoleCircumference: '',
    step3ArmLength: '',
    step3Remark: '',
    step3Photos: [],

    step4IpAddress: '',
    step4Photos: [],
    editStep: 0,  // 0=非编辑模式, 1-4=编辑哪个步骤
    viewStep: 0,  // 0=不查看, 1-4=查看哪个已完成步骤（只读）
  },

  onLoad(options) {
    this._requestCameraAuth();
    // Load Chinese font for canvas watermark

    if (options.id) {
      this.setData({ ticketId: options.id });
      this.loadTicket();
    }
  },

  onUnload() {
    // Save current photos before leaving (so they persist on return)
    ['step1Photos', 'step2Photos', 'step3Photos', 'step4Photos'].forEach(f => this._saveStepPhotos(f));
  },

  _saveStepPhotos(stepField) {
    try { wx.setStorageSync('pending_step_' + this.data.ticketId + '_' + stepField, this.data[stepField]); } catch(e) { console.error('saveStepPhotos error:', e); }
  },
  _loadSavedStepPhotos(stepField) {
    try {
      const saved = wx.getStorageSync('pending_step_' + this.data.ticketId + '_' + stepField);
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch(e) { console.error('loadSavedStepPhotos error:', e); }
    return null;
  },
  _clearStepPhotos(stepField) {
    this._cleanStepTempFiles(stepField);
    try { wx.removeStorageSync('pending_step_' + this.data.ticketId + '_' + stepField); } catch(e) { console.error('clearStepPhotos error:', e); }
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

  // 预加载位置信息（页面级缓存）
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


  // 静默加载工单数据（不显示loading）
  async _reloadTicketSilent() {
    try {
      const res = await app.request({ url: '/tickets/' + this.data.ticketId });
      const t = res.data;
      const safeParse = (v) => {
        if (!v) return [];
        if (Array.isArray(v)) return v;
        try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch(e) { return []; }
      };
      this.setData({
        ticket: t,
        currentStep: t.currentStep || 1,
        step1Status: t.step1Status || 'completed',
        step1Remark: t.step1Remark || '',
        step1Photos: safeParse(t.step1Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
        step1BracketLength1: t.step1BracketLength1 ? String(t.step1BracketLength1) : '',
        step1BracketLength2: t.step1BracketLength2 ? String(t.step1BracketLength2) : '',
        step1BracketLength3: t.step1BracketLength3 ? String(t.step1BracketLength3) : '',
        step1FlangeType: t.step1FlangeType || '',
        step1BoxDirection: t.step1BoxDirection || '',
        step2Status: t.step2Status || '',
        step2CableMeters: t.step2CableMeters ? String(t.step2CableMeters) : '',
        step2PowerType: t.step2PowerType || '',
        step2MeterNo: t.step2MeterNo || '',
        step2ContactName: t.step2ContactName || '',
        step2ContactPhone: t.step2ContactPhone || '',
        step2Remark: t.step2Remark || '',
        step2Photos: safeParse(t.step2Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
        step3Status: t.step3Status || 'completed',
        poleType: t.step3PoleType || 'completed',
        poleTypeLabel: t.step3PoleType === 'skipped' ? '无需立杆' : (t.step3PoleType === 'baogan' ? '抱杆' : (t.step3PoleType === 'bigua' ? '壁挂' : '立杆完成')),
        step3PoleCircumference: t.step3PoleCircumference || '',
        step3ArmLength: t.step3ArmLength || '',
        step3Remark: t.step3Remark || '',
        step3Photos: safeParse(t.step3Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
        step4IpAddress: t.step4IpAddress || '',
        step4Photos: safeParse(t.step4Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
      });
    } catch(e) { console.error('_reloadTicketSilent error:', e); }
  },

  async loadTicket() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/tickets/' + this.data.ticketId });
      const t = res.data;
      const safeParse = (v) => {
        if (!v) return [];
        if (Array.isArray(v)) return v;
        try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch(e) { return []; }
      };
      this.setData({
        ticket: t,
        currentStep: t.currentStep || 1,
        step1Status: t.step1Status || 'completed',
        step1Remark: t.step1Remark || '',
        step1Photos: safeParse(t.step1Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
        step1BracketLength1: t.step1BracketLength1 ? String(t.step1BracketLength1) : '',
        step1BracketLength2: t.step1BracketLength2 ? String(t.step1BracketLength2) : '',
        step1BracketLength3: t.step1BracketLength3 ? String(t.step1BracketLength3) : '',
        step1FlangeType: t.step1FlangeType || '',
        step1BoxDirection: t.step1BoxDirection || '',
        step2Status: t.step2Status || '',
        step2CableMeters: t.step2CableMeters ? String(t.step2CableMeters) : '',
        step2PowerType: t.step2PowerType || '',
        step2MeterNo: t.step2MeterNo || '',
        step2ContactName: t.step2ContactName || '',
        step2ContactPhone: t.step2ContactPhone || '',
        step2Remark: t.step2Remark || '',
        step2Photos: safeParse(t.step2Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
        step3Status: t.step3Status || 'completed',
        poleType: t.step3PoleType || 'completed',
        poleTypeLabel: t.step3PoleType === 'skipped' ? '无需立杆' : (t.step3PoleType === 'baogan' ? '抱杆' : (t.step3PoleType === 'bigua' ? '壁挂' : '立杆完成')),
        step3PoleCircumference: t.step3PoleCircumference || '',
        step3ArmLength: t.step3ArmLength || '',
        step3Remark: t.step3Remark || '',
        step3Photos: safeParse(t.step3Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
        step4IpAddress: t.step4IpAddress || '',
        step4Photos: safeParse(t.step4Photos).map(p => p.startsWith('http') ? p : (app.globalData.API_BASE.replace('/api','') + p)),
      });

      // Restore saved local photos (if any)
      ['step1Photos', 'step2Photos', 'step3Photos', 'step4Photos'].forEach(field => {
        const saved = this._loadSavedStepPhotos(field);
        if (saved) this.setData({ [field]: saved });
      });

      // 预加载位置信息
      const devName = t.device ? (t.device.name || t.device.code || '') : '';
      this._loadLocationInfo(devName);
    } catch(e) { console.error('loadTicket error:', e); } finally {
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

            // 水印信息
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

            // 半透明背景条
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, h - barH, w, barH);

            // 白色文字
            ctx.fillStyle = '#ffffff';
            ctx.font = fontSize + 'px sans-serif';
            ctx.textBaseline = 'top';

            const padding = Math.round(fontSize * 0.8);
            let y = h - barH + Math.round(fontSize * 0.6);
            for (let line of lines) { if (typeof line !== 'string') line = String(line);
              ctx.fillText(line, padding, y);
              y += Math.round(fontSize * 1.4);
            }

            // 导出
            wx.canvasToTempFilePath({
              canvas: canvas,
              fileType: 'jpg',
              quality: 0.85,
              success: (r) => {
                resolve(r.tempFilePath);
              },
              fail: (err) => {
                console.error('[WM] 导出失败:', JSON.stringify(err));
                resolve(filePath);
              },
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

  // ========== 拍照并加水印 ==========
  async takePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    const remain = 9 - this.data[stepField].length;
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

      let photos = [...this.data[stepField]];
      const baseIdx = photos.length;

      for (const f of res.tempFiles) {
        photos.push(f.tempFilePath);
      }
      this.setData({ [stepField]: photos });

      // 逐张添加水印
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
      this.setData({ [stepField]: [...photos] });
      this._saveStepPhotos(stepField);
    } catch (e) {
      if (e.errMsg && e.errMsg.indexOf('cancel') === -1) {
        wx.showToast({ title: '拍照失败', icon: 'none' });
      }
    }
  },

  // 从相册选择
  async choosePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    const remain = 9 - this.data[stepField].length;
    if (remain <= 0) {
      wx.showToast({ title: '最多9张', icon: 'none' });
      return;
    }
    try {
      const res = await wx.chooseMedia({
        count: remain,
        mediaType: ['image'],
        sourceType: ['album'],
      });

      let photos = [...this.data[stepField]];
      const baseIdx = photos.length;

      for (const f of res.tempFiles) {
        photos.push(f.tempFilePath);
      }
      this.setData({ [stepField]: photos });

      for (let i = baseIdx; i < photos.length; i++) {
        try {
          const wm = await this.addWatermark(photos[i]);
          if (wm !== photos[i]) {
            photos[i] = wm;
          }
        } catch(err) { console.error('Error:', err); }
      }
      this.setData({ [stepField]: [...photos] });
      this._saveStepPhotos(stepField);
    } catch (e) {
      wx.showToast({ title: '选择失败', icon: 'none' });
    }
  },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({ current: src, urls: [src] });
  },

  removePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    const idx = e.currentTarget.dataset.idx;
    const photos = [...this.data[stepField]];
    const removed = photos.splice(idx, 1)[0];
    this.setData({ [stepField]: photos });
    this._cleanTempFile(removed);
    this._saveStepPhotos(stepField);
  },
  // 标注照片
  annotatePhoto(e) {
    const field = e.currentTarget.dataset.field;
    const idx = e.currentTarget.dataset.idx;
    const photos = this.data[field];
    if (!photos || idx >= photos.length) return;
    const src = photos[idx];
    // 注册回调
    const self = this;
    getApp().globalData._annotateCallback = function(newPath, photoIdx, stepField) {
      const f = stepField || field;
      const arr = [...self.data[f]];
      if (photoIdx >= 0 && photoIdx < arr.length) {
        arr[photoIdx] = newPath;
        self.setData({ [f]: arr });
        self._saveStepPhotos(f);
      }
    };
    wx.navigateTo({
      url: '/pages/photo-annotate/photo-annotate?src=' + encodeURIComponent(src) + '&idx=' + idx + '&field=' + field
    });
  },


  // 清理临时文件
  _cleanTempFile(path) {
    if (!path) return;
    try { wx.getFileSystemManager().unlink({ filePath: path, fail: () => {} }); } catch(e) { console.error('Error:', e); }
  },
  _cleanStepTempFiles(stepField) {
    for (const p of (this.data[stepField] || [])) this._cleanTempFile(p);
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onPowerTypeChange(e) {
    const idx = Number(e.detail.value);
    this.setData({ step2PowerTypeIdx: idx, step2PowerType: this.data.powerTypeOptions[idx].value });
  },

  onStep1TypeChange(e) {
    const idx = Number(e.detail.value);
    const types = ['completed', 'bigua', 'baogan'];
    const labels = this.data.step1TypeOptions;
    this.setData({
      step1Status: types[idx],
      step1TypeLabel: labels[idx],
    });
  },

  onFlangeTypeChange(e) {
    const flangeType = this.data.flangeTypeOptions[e.detail.value];
    const update = { step1FlangeType: flangeType };
    // 球机法兰1个支臂，双法兰2个，三法兰3个 — 清除多余的
    if (flangeType === '球机法兰') {
      update.step1BracketLength2 = '';
      update.step1BracketLength3 = '';
    } else if (flangeType === '90度双法兰' || flangeType === '180度双法兰') {
      update.step1BracketLength3 = '';
    }
    // 270度三法兰：保留全部3个
    this.setData(update);
  },

  onBoxDirectionChange(e) {
    this.setData({ step1BoxDirection: this.data.boxDirectionOptions[e.detail.value] });
  },

  onPoleTypeChange(e) {
    const idx = Number(e.detail.value);
    const labels = this.data.poleTypeOptions;
    const types = ['completed', 'baogan', 'bigua'];
    const statusMap = { 'completed': 'completed', 'baogan': 'completed', 'bigua': 'completed' };
    this.setData({
      poleType: types[idx],
      poleTypeLabel: labels[idx],
      step3Status: statusMap[types[idx]],
    });
  },

  // ========== 点击步骤条 ==========
  onStepTap(e) {
    const step = Number(e.currentTarget.dataset.step);
    const cs = this.data.currentStep;
    if (step < cs || cs === 0) {
      // 已完成步骤 → 显示只读卡片
      this.setData({ viewStep: step, editStep: 0 });
    } else if (step === cs) {
      // 当前步骤 → 清除查看状态，显示表单
      this.setData({ viewStep: 0, editStep: 0 });
    }
  },

  // 进入编辑模式
  enterEdit(e) {
    const step = Number(e.currentTarget.dataset.step);
    this.setData({ editStep: step, viewStep: 0 });
    this.loadTicket();
  },

  cancelEdit() {
    this.setData({ editStep: 0, viewStep: 0 });
    this.loadTicket();
  },

  

  // ========== 重置（删除）已保存的步骤 ==========
  resetStep(e) {
    const step = Number(e.currentTarget.dataset.step);
    const stepNames = { 1: '基础', 2: '放线', 3: '立杆', 4: '安装调试' };
    wx.showModal({
      title: '确认删除',
      content: '返回第' + (step-1) + '步？第' + step + '步（' + stepNames[step] + '）的数据将被清除。',
      confirmColor: '#e74c3c',
      success: (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '返回中...' });
        app.request({
          url: '/tickets/' + this.data.ticketId + '/step/' + step + '/reset',
          method: 'POST',
        }).then(async (r) => {
          wx.hideLoading();
          wx.showToast({ title: '已返回上一步', icon: 'success' });
          const prevStep = step - 1;
          // 先加载最新数据，再设置编辑模式
          this.setData({ viewStep: 0, editStep: 0 });
          await this._reloadTicketSilent();
          this.setData({ editStep: prevStep >= 1 ? prevStep : 0 });
        }).catch((err) => {
          wx.hideLoading();
          wx.showToast({ title: err.message || '删除失败', icon: 'none' });
        });
      },
    });
  },

// ========== 上传照片 ==========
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
              if (d.data && Array.isArray(d.data)) { urls.push(...d.data); }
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

  // ========== 提交各步骤 ==========
  async submitStep(e) {
    const step = Number(e.currentTarget.dataset.step);
    console.log('[submitStep] step=' + step + ' editStep=' + this.data.editStep + ' currentStep=' + this.data.currentStep + ' submitting=' + this.data.submitting);
    let data = {};
    const isEdit = !!this.data.editStep;

    // 编辑模式：只上传新拍照（本地文件），已有的URL跳过
    const filterNewPhotos = (photos) => {
      if (!photos || photos.length === 0) return [];
      return photos.filter(p => !p.startsWith('http'));
    };

    switch(step) {
      case 1: {
        let u1 = [];
        if (isEdit) {
          const newPhotos = filterNewPhotos(this.data.step1Photos);
          if (newPhotos.length > 0) u1 = await this.uploadPhotos(newPhotos);
        } else {
          if (this.data.step1Photos.length > 0) {
            u1 = await this.uploadPhotos(this.data.step1Photos);
          }
        }
        const step1Type = this.data.step1Status || 'completed';
        data = { status: step1Type, remark: this.data.step1Remark || '' };
        if (step1Type === 'completed') {
          data.bracketLength1 = this.data.step1BracketLength1 || '';
          data.bracketLength2 = this.data.step1BracketLength2 || '';
          data.bracketLength3 = this.data.step1BracketLength3 || '';
          data.flangeType = this.data.step1FlangeType || '';
          data.boxDirection = this.data.step1BoxDirection || '';
        } else if (step1Type === 'baogan') {
          data.bracketLength1 = this.data.step1PoleCircumference || '';
        }
        if (u1.length > 0) data.photos = u1;
        break;
      }
      case 2: {
        if (!isEdit) {
          if (!this.data.step2CableMeters) { wx.showToast({ title: '请填写放线米数', icon: 'none' }); return; }
          if (!this.data.step2PowerType) { wx.showToast({ title: '请选择搭电方式', icon: 'none' }); return; }
        }
        if (this.data.step2PowerType === 'open_meter' && !this.data.step2MeterNo) {
          wx.showToast({ title: '开表需填写表号', icon: 'none' }); return;
        }
        if (this.data.step2PowerType === 'negotiate' && (!this.data.step2ContactName || !this.data.step2ContactPhone)) {
          wx.showToast({ title: '协商用电需填写联系人及联系方式', icon: 'none' }); return;
        }
        let u2 = [];
        if (isEdit) {
          const newPhotos = filterNewPhotos(this.data.step2Photos);
          if (newPhotos.length > 0) u2 = await this.uploadPhotos(newPhotos);
        } else {
          if (this.data.step2Photos.length === 0) { wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return; }
          u2 = await this.uploadPhotos(this.data.step2Photos);
        }
        data = {
          cableMeters: this.data.step2CableMeters, powerType: this.data.step2PowerType,
          meterNo: this.data.step2MeterNo, contactName: this.data.step2ContactName,
          contactPhone: this.data.step2ContactPhone, remark: this.data.step2Remark,
        };
        if (u2.length > 0) data.photos = u2;
        break;
      }
      case 3: {
        let u3 = [];
        if (this.data.step3Status !== 'skipped') {
          if (isEdit) {
            const newPhotos = filterNewPhotos(this.data.step3Photos);
            if (newPhotos.length > 0) u3 = await this.uploadPhotos(newPhotos);
          } else {
            if (this.data.step3Photos.length > 0) {
              u3 = await this.uploadPhotos(this.data.step3Photos);
            }
          }
        }
        data = {
          status: this.data.step3Status,
          poleType: this.data.poleType,
          poleCircumference: this.data.step3PoleCircumference || null,
          armLength: this.data.step3ArmLength || null,
          remark: this.data.step3Remark || '',
        };
        if (u3.length > 0) data.photos = u3;
        break;
      }
      case 4: {
        if (!isEdit) {
          if (!this.data.step4IpAddress) { wx.showToast({ title: '请填写IP地址', icon: 'none' }); return; }
          if (this.data.step4Photos.length === 0) { wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return; }
        }
        let u4 = [];
        if (isEdit) {
          const newPhotos = filterNewPhotos(this.data.step4Photos);
          if (newPhotos.length > 0) u4 = await this.uploadPhotos(newPhotos);
        } else {
          u4 = await this.uploadPhotos(this.data.step4Photos);
        }
        data = { ipAddress: this.data.step4IpAddress };
        if (u4.length > 0) data.photos = u4;
        break;
      }
    }

    // 前端空数据校验
    if (!data || Object.keys(data).length === 0) {
      wx.showToast({ title: '请填写表单数据后再保存', icon: 'none', duration: 2000 });
      return;
    }
    // 至少要有照片、备注或任意非空字段
    const hasPhotos = data.photos && data.photos.length > 0;
    const hasRemark = data.remark && String(data.remark).trim();
    const hasAnyField = Object.keys(data).some(k => {
      if (k === 'photos' || k === 'status') return false;
      return data[k] !== undefined && data[k] !== null && String(data[k]).trim() !== '';
    });
    if (!hasPhotos && !hasRemark && !hasAnyField) {
      wx.showToast({ title: '请填写信息或拍照后再保存', icon: 'none', duration: 2000 });
      return;
    }
    this.setData({ submitting: true });
    try {
      await app.request({
        url: '/tickets/' + this.data.ticketId + '/step/' + step,
        method: 'POST',
        data: data,
      });
      // 清除该步骤照片
      const stepField = 'step' + step + 'Photos';
      this._clearStepPhotos(stepField);
      if (this.data.editStep) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        this.setData({ editStep: 0, viewStep: 0 });
        setTimeout(() => this.loadTicket(), 800);
      } else if (step === 4) {
        wx.showToast({ title: '全部完成！', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        wx.showToast({ title: '第' + step + '步完成', icon: 'success' });
        setTimeout(() => this.loadTicket(), 1000);
      }
    } catch(err) {
      console.error('[submitStep] CAUGHT ERROR:', JSON.stringify(err), err && err.message);
      wx.showToast({ title: err.message || '保存失败，请重试', icon: 'none', duration: 3000 });
    } finally {
      this.setData({ submitting: false });
    }
  },
});
