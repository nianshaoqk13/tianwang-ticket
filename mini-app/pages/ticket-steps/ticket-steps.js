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
  async takePhoto(e) {
    const stepField = e.currentTarget.dataset.field; // 如 step1Photos
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data[stepField].length,
        mediaType: ['image'],
        sourceType: ['camera'],
        camera: 'back',
      });

      const newPhotos = [...this.data[stepField]];

      for (const tempFile of res.tempFiles) {
        // 加水印
        const watermarked = await this.addWatermark(tempFile.tempFilePath);
        newPhotos.push(watermarked);
      }

      this.setData({ [stepField]: newPhotos });
    } catch(e) {}
  },

  // 从相册选择
  async choosePhoto(e) {
    const stepField = e.currentTarget.dataset.field;
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data[stepField].length,
        mediaType: ['image'],
        sourceType: ['album'],
      });

      const newPhotos = [...this.data[stepField]];
      for (const tempFile of res.tempFiles) {
        const watermarked = await this.addWatermark(tempFile.tempFilePath);
        newPhotos.push(watermarked);
      }
      this.setData({ [stepField]: newPhotos });
    } catch(e) {}
  },

  // 给图片加水印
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
  async uploadPhotos(filePaths) {
    const app = getApp();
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
              if (data.code === 0) { resolve(data.data); }
              else { reject(new Error(data.message || 'upload failed')); }
            } catch(e) { reject(e); }
          },
          fail: (err) => reject(err),
        });
      });
      urls.push(...result);
    }
    return urls;
  },

  async submitStep(e) {
    const step = e.currentTarget.dataset.step;
    let data = {};
    let canSubmit = true;

    switch(step) {
      case 1:
        if (this.data.step1Photos.length === 0) {
          wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
        }
        const u1 = await this.uploadPhotos(this.data.step1Photos);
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
        if (this.data.step3Photos.length === 0) {
          wx.showToast({ title: '请至少拍一张照片', icon: 'none' }); return;
        }
        const u3 = await this.uploadPhotos(this.data.step3Photos);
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
