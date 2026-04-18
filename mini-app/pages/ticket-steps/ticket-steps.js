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
    step3Photos: [],

    step4IpAddress: '',
    step4Photos: [],
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ ticketId: options.id });
      this.loadTicket();
    }
  },

  async loadTicket() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/tickets/' + this.data.ticketId });
      const t = res.data;
      this.setData({
        ticket: t,
        currentStep: t.currentStep || 1,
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
        step3Photos: t.step3Photos ? JSON.parse(t.step3Photos) : [],
        step4IpAddress: t.step4IpAddress || '',
        step4Photos: t.step4Photos ? JSON.parse(t.step4Photos) : [],
      });
    } catch(e) {} finally {
      this.setData({ loading: false });
    }
  },

  // ========== 水印绘制 ==========
  addWatermark(filePath) {
    return new Promise((resolve, reject) => {
      const query = wx.createSelectorQuery();
      query.select('#wm-canvas').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          console.warn('Canvas node not found, skip watermark');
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

          // 画原图
          ctx.drawImage(img, 0, 0, w, h);

          // 水印参数
          const now = new Date();
          const timeStr = now.getFullYear() + '-' +
            String(now.getMonth() + 1).padStart(2, '0') + '-' +
            String(now.getDate()).padStart(2, '0') + ' ' +
            String(now.getHours()).padStart(2, '0') + ':' +
            String(now.getMinutes()).padStart(2, '0') + ':' +
            String(now.getSeconds()).padStart(2, '0');
          const fontSize = Math.max(Math.round(w * 0.035), 20);
          const lines = 2;
          const barH = fontSize * lines * 1.6 + 24;

          // 半透明背景条
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(0, h - barH, w, barH);

          // 白色文字
          ctx.fillStyle = '#ffffff';
          ctx.font = fontSize + 'px sans-serif';
          ctx.textBaseline = 'top';

          const padding = 20;
          let y = h - barH + 14;
          ctx.fillText('天网维护工单系统', padding, y);
          y += fontSize * 1.5;
          ctx.fillText(timeStr, padding, y);

          // 导出
          wx.canvasToTempFilePath({
            canvas: canvas,
            fileType: 'jpg',
            quality: 0.85,
            success: (r) => resolve(r.tempFilePath),
            fail: () => resolve(filePath),
          }, this);
        };
        img.onerror = () => {
          console.warn('Image load failed for watermark');
          resolve(filePath);
        };
        img.src = filePath;
      });
    });
  },

  // ========== 拍照并加水印 ==========
  async takePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data[stepField].length,
        mediaType: ['image'],
        sourceType: ['camera'],
        camera: 'back',
      });
      const newPhotos = [...this.data[stepField]];
      for (const f of res.tempFiles) {
        newPhotos.push(f.tempFilePath);
      }
      this.setData({ [stepField]: newPhotos });

      // 逐张添加水印
      for (let i = 0; i < newPhotos.length; i++) {
        const path = newPhotos[i];
        // 跳过已处理的（已有水印的是 wxfile:// 开头的临时文件）
        if (path.indexOf('tmp') === -1 && path.indexOf('wxfile') === -1) continue;
        try {
          const watermarked = await this.addWatermark(path);
          if (watermarked !== path) {
            newPhotos[i] = watermarked;
          }
        } catch(err) {
          console.warn('watermark failed for photo', i, err);
        }
      }
      this.setData({ [stepField]: [...newPhotos] });
    } catch(e) {
      wx.showToast({ title: '拍照失败', icon: 'none' });
    }
  },

  // 从相册选择（也有水印）
  async choosePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data[stepField].length,
        mediaType: ['image'],
        sourceType: ['album'],
      });
      const newPhotos = [...this.data[stepField]];
      for (const f of res.tempFiles) {
        newPhotos.push(f.tempFilePath);
      }
      this.setData({ [stepField]: newPhotos });

      for (let i = 0; i < newPhotos.length; i++) {
        const path = newPhotos[i];
        try {
          const watermarked = await this.addWatermark(path);
          if (watermarked !== path) {
            newPhotos[i] = watermarked;
          }
        } catch(err) {}
      }
      this.setData({ [stepField]: [...newPhotos] });
    } catch(e) {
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

  onStep3StatusChange(e) {
    const options = ['completed', 'skipped'];
    this.setData({ step3Status: options[e.detail.value] });
  },

  // ========== 上传照片 ==========
  uploadPhotos(filePaths) {
    return new Promise((resolve, reject) => {
      if (!filePaths || filePaths.length === 0) { resolve([]); return; }
      const urls = [];
      let done = 0;
      const total = filePaths.length;
      const getApp2 = getApp;

      filePaths.forEach((fp, idx) => {
        wx.uploadFile({
          url: getApp2().globalData.API_BASE + '/upload',
          filePath: fp,
          name: 'files',
          header: { Authorization: 'Bearer ' + getApp2().globalData.token },
          success: (res) => {
            if (res.statusCode !== 201 && res.statusCode !== 200) {
              done++;
              if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('上传失败')); }
              return;
            }
            try {
              const d = JSON.parse(res.data);
              if (d.data && Array.isArray(d.data)) { urls.push(...d.data); }
              else if (d.code === 0 && d.data) { urls.push(...d.data); }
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
        data = { status: this.data.step3Status, photos: u3 };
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
