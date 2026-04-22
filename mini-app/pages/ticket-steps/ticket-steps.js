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
    step1Remark: '',
    step1Photos: [],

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
    editStep1: false,
    editStep2: false,
    editStep3: false,
    editStep4: false,
    editPhotos: [],   // 当前查看的步骤（0=默认显示currentStep）
  },

  onLoad(options) {
    this._requestCameraAuth();
    if (options.id) {
      this.setData({ ticketId: options.id });
      this.loadTicket();
    }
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

    wx.getLocation({
      type: 'gcj02',
      success: (loc) => {
        baseInfo.latitude = loc.latitude;
        baseInfo.longitude = loc.longitude;
        // 反向地理编码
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
  },

  async loadTicket() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/tickets/' + this.data.ticketId });
      const t = res.data;
      const cs = t.currentStep || 1;
      this.setData({
        ticket: t,
        currentStep: cs,
        step1Status: t.step1Status || 'completed',
        step1Remark: t.step1Remark || '',
        step1Photos: t.step1Photos ? JSON.parse(t.step1Photos) : [],
        step2CableMeters: t.step2CableMeters ? String(t.step2CableMeters) : '',
        step2PowerType: t.step2PowerType || '',
        step2MeterNo: t.step2MeterNo || '',
        step2ContactName: t.step2ContactName || '',
        step2ContactPhone: t.step2ContactPhone || '',
        step2Remark: t.step2Remark || '',
        step2Photos: t.step2Photos ? JSON.parse(t.step2Photos) : [],
        step3Status: t.step3Status || 'completed',
        poleType: t.step3Status === 'completed' ? 'completed' : (t.step3Status || 'completed'),
        poleTypeLabel: t.step3Status === 'skipped' ? '无需立杆' : (t.step3Status === 'baogan' ? '抱杆' : (t.step3Status === 'bigua' ? '壁挂' : '立杆完成')),
        step3PoleCircumference: t.step3PoleCircumference || '',
        step3ArmLength: t.step3ArmLength || '',
        step3Remark: t.step3Remark || '',
        step3Photos: t.step3Photos ? JSON.parse(t.step3Photos) : [],
        step4IpAddress: t.step4IpAddress || '',
        step4Photos: t.step4Photos ? JSON.parse(t.step4Photos) : [],
      });
      // 预加载位置信息
      const devName = t.device ? (t.device.name || t.device.code || '') : '';
      this._loadLocationInfo(devName);
    } catch(e) {} finally {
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

            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);

            // 水印信息
            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const timeStr = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

            const info = this._cachedWmInfo || {};
            const lines = [
              '维护内容: ' + (info.deviceName || '—'),
              '时间: ' + timeStr,
              '经纬度: ' + (info.latitude ? info.latitude.toFixed(6) + ', ' + info.longitude.toFixed(6) : '—'),
              '地点: ' + (info.locationName || '—'),
              '维护人: ' + (info.userName || '—'),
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
            for (const line of lines) {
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
        } catch (err) {}
      }
      this.setData({ [stepField]: [...photos] });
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
    photos.splice(idx, 1);
    this.setData({ [stepField]: photos });
  },


  editStep(e) {
    const step = e.currentTarget ? Number(e.currentTarget.dataset.step) : Number(e);
    this.setData({ editStep1: step === 1, editStep2: step === 2, editStep3: step === 3, editStep4: step === 4, editPhotos: [] });
  },

  cancelEdit() {
    this.setData({ editStep1: false, editStep2: false, editStep3: false, editStep4: false, editPhotos: [] });
  },

  async takeEditPhoto() {
    const remain = 9 - this.data.editPhotos.length;
    if (remain <= 0) { wx.showToast({ title: '最多9张', icon: 'none' }); return; }
    try {
      const res = await wx.chooseMedia({ count: remain, mediaType: ['image'], sourceType: ['camera'], camera: 'back' });
      let photos = [...this.data.editPhotos];
      const baseIdx = photos.length;
      for (const f of res.tempFiles) photos.push(f.tempFilePath);
      this.setData({ editPhotos: photos });
      for (let i = baseIdx; i < photos.length; i++) {
        try { const wm = await this.addWatermark(photos[i]); if (wm !== photos[i]) photos[i] = wm; } catch(err) {}
      }
      this.setData({ editPhotos: [...photos] });
    } catch(e) { if (e.errMsg && e.errMsg.indexOf('cancel') === -1) wx.showToast({ title: '拍照失败', icon: 'none' }); }
  },

  removeEditPhoto(e) {
    const idx = e.currentTarget.dataset.idx;
    const photos = [...this.data.editPhotos];
    photos.splice(idx, 1);
    this.setData({ editPhotos: photos });
  },

  async submitEditStep(e) {
    const step = e.currentTarget.dataset.step;
    if (this.data.editPhotos.length === 0) { wx.showToast({ title: '请先拍照', icon: 'none' }); return; }
    this.setData({ submitting: true });
    try {
      const urls = await this.uploadPhotos(this.data.editPhotos);
      await app.request({
        url: '/tickets/' + this.data.ticketId + '/step/' + step,
        method: 'POST',
        data: { photos: urls, status: this.data['step' + step + 'Status'] || 'completed' },
      });
      wx.showToast({ title: '已补充', icon: 'success' });
      this.setData({ editStep1: false, editStep2: false, editStep3: false, editStep4: false, editPhotos: [] });
      setTimeout(() => this.loadTicket(), 800);
    } catch(err) { wx.showToast({ title: err.message || '提交失败', icon: 'none' }); }
    finally { this.setData({ submitting: false }); }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onPowerTypeChange(e) {
    this.setData({ step2PowerType: this.data.powerTypeOptions[e.detail.value].value });
  },

  onStep1StatusChange(e) {
    const options = ['completed', 'skipped'];
    this.setData({ step1Status: options[e.detail.value] });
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

  // ========== 提交各步骤 ==========
  async submitStep(e) {
    const step = e.currentTarget.dataset.step;
    let data = {};

    switch(step) {
      case 1: {
        let u1 = [];
        if (this.data.step1Status !== 'skipped') {
          if (this.data.step1Photos.length === 0) {
            wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
          }
          u1 = await this.uploadPhotos(this.data.step1Photos);
        }
        data = { status: this.data.step1Status, remark: this.data.step1Remark, photos: u1 };
        break;
      }
      case 2: {
        if (!this.data.step2CableMeters) { wx.showToast({ title: '请填写放线米数', icon: 'none' }); return; }
        if (!this.data.step2PowerType) { wx.showToast({ title: '请选择搭电方式', icon: 'none' }); return; }
        if (this.data.step2PowerType === 'open_meter' && !this.data.step2MeterNo) {
          wx.showToast({ title: '开表需填写表号', icon: 'none' }); return;
        }
        if (this.data.step2PowerType === 'negotiate' && (!this.data.step2ContactName || !this.data.step2ContactPhone)) {
          wx.showToast({ title: '协商用电需填写联系人及联系方式', icon: 'none' }); return;
        }
        if (this.data.step2Photos.length === 0) { wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return; }
        const u2 = await this.uploadPhotos(this.data.step2Photos);
        data = {
          cableMeters: this.data.step2CableMeters, powerType: this.data.step2PowerType,
          meterNo: this.data.step2MeterNo, contactName: this.data.step2ContactName,
          contactPhone: this.data.step2ContactPhone, remark: this.data.step2Remark, photos: u2,
        };
        break;
      }
      case 3: {
        let u3 = [];
        if (this.data.step3Status !== 'skipped') {
          if (this.data.step3Photos.length === 0) { wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return; }
          u3 = await this.uploadPhotos(this.data.step3Photos);
        }
        data = {
          status: this.data.step3Status,
          photos: u3,
          poleType: this.data.poleType,
          poleCircumference: this.data.step3PoleCircumference || null,
          armLength: this.data.step3ArmLength || null,
          remark: this.data.step3Remark || '',
        };
        break;
      }
      case 4: {
        if (!this.data.step4IpAddress) { wx.showToast({ title: '请填写IP地址', icon: 'none' }); return; }
        if (this.data.step4Photos.length === 0) { wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return; }
        const u4 = await this.uploadPhotos(this.data.step4Photos);
        data = { ipAddress: this.data.step4IpAddress, photos: u4 };
        break;
      }
    }

    this.setData({ submitting: true });
    try {
      await app.request({
        url: '/tickets/' + this.data.ticketId + '/step/' + step,
        method: 'POST',
        data: data,
      });
      wx.showToast({ title: '第' + step + '步完成', icon: 'success' });
      if (step === 4) {
        setTimeout(() => wx.navigateBack(), 1500);
      } else {
        setTimeout(() => this.loadTicket(), 1000);
      }
    } catch(err) {
      wx.showToast({ title: err.message || '提交失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },
});
