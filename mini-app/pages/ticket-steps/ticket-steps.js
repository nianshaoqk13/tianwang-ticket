// pages/ticket-steps/ticket-steps.js
const app = getApp();

Page({
  data: {
    ticketId: '',
    ticket: null,
    currentStep: 1,
    loading: true,
    submitting: false,

    // 第1步 基础
    step1Status: 'completed', // completed / skipped
    step1Remark: '',
    step1Photos: [],

    // 第2步 放线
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

    // 第3步 立杆
    step3Status: 'completed', // completed / skipped
    step3Photos: [],

    // 第4步 设备安装调试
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
        // 回填已有数据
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

  // ========== 拍照并加水印 ==========
// 拍照上传（直接上传，无客户端水印）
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
      console.log('拍照成功:', stepField, newPhotos.length);
      this.setData({ [stepField]: newPhotos });
    } catch(e) {
      console.error('takePhoto error:', e);
      wx.showToast({ title: '拍照失败', icon: 'none' });
    }
  },

  // 从相册选择（无水印）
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
    } catch(e) {
      wx.showToast({ title: '选择失败', icon: 'none' });
    }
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
    ctx.setFontSize(fontSize);
    ctx.setFillStyle('rgba(255,255,255,0.9)');

    // 半透明背景条
    const lines = lat ? 3 : 2;
    const barH = fontSize * lines * 1.6 + 20;
    ctx.setFillStyle('rgba(0,0,0,0.4)');
    ctx.fillRect(0, h - barH, w, barH);

    ctx.setFillStyle('#ffffff');
    ctx.setFontSize(fontSize);

    const padding = 20;
    let y = h - barH + fontSize + 15;

    ctx.fillText('天网维护工单系统', padding, y);
    y += fontSize * 1.5;
    ctx.fillText(timeStr, padding, y);

    if (lat && lng) {
      y += fontSize * 1.5;
      ctx.fillText('位置: ' + lat.toFixed(6) + ', ' + lng.toFixed(6), padding, y);
    }
  },

  // 预览图片
  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({ current: src, urls: [src] });
  },

  // 删除照片
  removePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    const idx = e.currentTarget.dataset.idx;
    const photos = [...this.data[stepField]];
    photos.splice(idx, 1);
    this.setData({ [stepField]: photos });
  },

  // ========== 表单输入 ==========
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

  // ========== 提交各步骤 ==========
  // upload photos to server
  // 上传照片到服务器
  uploadPhotos(filePaths) {
    return new Promise((resolve, reject) => {
      if (!filePaths || filePaths.length === 0) { resolve([]); return; }
      const urls = [];
      let done = 0;
      const total = filePaths.length;
      const app = getApp();

      filePaths.forEach((fp, idx) => {
        wx.uploadFile({
          url: app.globalData.API_BASE + '/upload',
          filePath: fp,
          name: 'files',
          header: { Authorization: 'Bearer ' + app.globalData.token },
          success: (res) => {
            console.log('upload[' + idx + ']:', res.statusCode);
            if (res.statusCode !== 201 && res.statusCode !== 200) {
              done++;
              if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('上传失败')); }
              return;
            }
            try {
              const d = JSON.parse(res.data);
              if (d.data && Array.isArray(d.data)) { urls.push(...d.data); }
              else if (d.code === 0 && d.data) { urls.push(...d.data); }
            } catch(e) { console.error('parse error:', e); }
            done++;
            if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('照片上传失败')); }
          },
          fail: (err) => {
            console.error('upload fail[' + idx + ']:', JSON.stringify(err));
            done++;
            if (done === total) { if (urls.length > 0) resolve(urls); else reject(new Error('网络错误')); }
          },
        });
      });
    });
  },

  async submitStep(e) {
    const step = e.currentTarget.dataset.step;
    let data = {};
    let canSubmit = true;

    switch(step) {
      case 1:
        let u1 = [];
        if (this.data.step1Status !== 'skipped') {
          if (this.data.step1Photos.length === 0) {
            wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
          }
          u1 = await this.uploadPhotos(this.data.step1Photos);
        }
        data = {
          status: this.data.step1Status,
          remark: this.data.step1Remark,
          photos: u1,
        };
        break;

      case 2:
        if (!this.data.step2CableMeters) {
          wx.showToast({ title: '请填写放线米数', icon: 'none' }); return;
        }
        if (!this.data.step2PowerType) {
          wx.showToast({ title: '请选择搭电方式', icon: 'none' }); return;
        }
        if (this.data.step2PowerType === 'open_meter' && !this.data.step2MeterNo) {
          wx.showToast({ title: '开表需填写表号', icon: 'none' }); return;
        }
        if (this.data.step2PowerType === 'negotiate' && (!this.data.step2ContactName || !this.data.step2ContactPhone)) {
          wx.showToast({ title: '协商用电需填写联系人及联系方式', icon: 'none' }); return;
        }
        if (this.data.step2Photos.length === 0) {
          wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
        }
        const u2 = await this.uploadPhotos(this.data.step2Photos);
        data = {
          cableMeters: this.data.step2CableMeters,
          powerType: this.data.step2PowerType,
          meterNo: this.data.step2MeterNo,
          contactName: this.data.step2ContactName,
          contactPhone: this.data.step2ContactPhone,
          remark: this.data.step2Remark,
          photos: u2,
        };
        break;

      case 3:
        let u3 = [];
        if (this.data.step3Status !== 'skipped') {
          if (this.data.step3Photos.length === 0) {
            wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
          }
          u3 = await this.uploadPhotos(this.data.step3Photos);
        }
        data = {
          status: this.data.step3Status,
          photos: u3,
        };
        break;

      case 4:
        if (!this.data.step4IpAddress) {
          wx.showToast({ title: '请填写IP地址', icon: 'none' }); return;
        }
        if (this.data.step4Photos.length === 0) {
          wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
        }
        const u4 = await this.uploadPhotos(this.data.step4Photos);
        data = {
          ipAddress: this.data.step4IpAddress,
          photos: u4,
        };
        break;
    }

    this.setData({ submitting: true });
    try {
      const res = await app.request({
        url: '/tickets/' + this.data.ticketId + '/step/' + step,
        method: 'POST',
        data: data,
      });

      wx.showToast({ title: '第' + step + '步完成', icon: 'success' });

      if (step === 4) {
        // 全部完成
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        // 加载下一步
        setTimeout(() => this.loadTicket(), 1000);
      }
    } catch(err) {
      wx.showToast({ title: err.message || '提交失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },
});
