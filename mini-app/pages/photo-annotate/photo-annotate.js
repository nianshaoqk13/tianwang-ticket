 
// pages/photo-annotate/photo-annotate.js
const app = getApp();

Page({
  data: {
    imageSrc: '',
    canvasW: 375,
    canvasH: 300,
    colors: [
      '#ff0000', '#ff8c00', '#ffd700',
      '#00cc00', '#00bfff', '#1e90ff',
      '#9933ff', '#333333', '#ffffff'
    ],
    currentColor: '#ff0000',
    widths: [
      { value: 2, label: '细' },
      { value: 5, label: '中' },
      { value: 10, label: '粗' },
    ],
    currentWidth: 5,
  },

  _canvas: null,
  _ctx: null,
  _paths: [],
  _currentPath: null,
  _isDrawing: false,
  _photoIndex: -1,
  _stepField: '',

  onLoad(options) {
    const src = decodeURIComponent(options.src || '');
    const photoIdx = options.idx !== undefined ? Number(options.idx) : -1;
    const stepField = options.field || '';
    this._photoIndex = photoIdx;
    this._stepField = stepField;

    if (!src) {
      wx.showToast({ title: '图片路径为空', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }

    const sysInfo = wx.getSystemInfoSync();
    const maxW = sysInfo.windowWidth - 16;
    const maxH = sysInfo.windowHeight - 180;

    wx.getImageInfo({
      src: src,
      success: (info) => {
        const imgW = info.width;
        const imgH = info.height;
        const scale = Math.min(maxW / imgW, maxH / imgH, 1);
        const cW = Math.round(imgW * scale);
        const cH = Math.round(imgH * scale);
        this.setData({ imageSrc: src, canvasW: cW, canvasH: cH });
        setTimeout(() => this._initCanvas(), 200);
      },
      fail: () => {
        this.setData({ imageSrc: src, canvasW: maxW, canvasH: Math.round(maxW * 0.75) });
        setTimeout(() => this._initCanvas(), 200);
      }
    });
  },

  _initCanvas() {
    const query = wx.createSelectorQuery();
    query.select('#draw-canvas').fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0] || !res[0].node) {
        console.error('[Annotate] Canvas not found');
        return;
      }
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      canvas.width = this.data.canvasW * dpr;
      canvas.height = this.data.canvasH * dpr;
      ctx.scale(dpr, dpr);
      this._canvas = canvas;
      this._ctx = ctx;
      this._paths = [];
      // 预加载背景图
      const bgImg = canvas.createImage();
      bgImg.onload = () => {
        this._bgImage = bgImg;
        this._drawBackground();
      };
      bgImg.onerror = () => {
        console.error('[Annotate] background image load failed');
        this._drawBackground();
      };
      bgImg.src = this.data.imageSrc;
    });
  },

  _drawBackground() {
    const ctx = this._ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.data.canvasW, this.data.canvasH);
    // 画原图作为背景
    if (this._bgImage) {
      ctx.drawImage(this._bgImage, 0, 0, this.data.canvasW, this.data.canvasH);
    }
  },

  _redraw() {
    if (!this._ctx) return;
    this._drawBackground();
    const ctx = this._ctx;
    for (const path of this._paths) {
      if (path.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.85;
      ctx.moveTo(path.points[0].x, path.points[0].y);
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  },

  onTouchStart(e) {
    const touch = e.touches[0];
    this._isDrawing = true;
    this._currentPath = {
      color: this.data.currentColor,
      width: this.data.currentWidth,
      points: [{ x: touch.x, y: touch.y }],
    };
    this._paths.push(this._currentPath);
  },

  onTouchMove(e) {
    if (!this._isDrawing || !this._ctx || !this._currentPath) return;
    const touch = e.touches[0];
    const pt = { x: touch.x, y: touch.y };
    this._currentPath.points.push(pt);
    // 实时绘制最后一条线段
    const pts = this._currentPath.points;
    if (pts.length >= 2) {
      const ctx = this._ctx;
      ctx.beginPath();
      ctx.strokeStyle = this._currentPath.color;
      ctx.lineWidth = this._currentPath.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.85;
      ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  },

  onTouchEnd() {
    this._isDrawing = false;
    this._currentPath = null;
  },

  pickColor(e) {
    this.setData({ currentColor: e.currentTarget.dataset.color });
  },

  pickWidth(e) {
    this.setData({ currentWidth: e.currentTarget.dataset.width });
  },

  undoDraw() {
    if (this._paths.length === 0) return;
    this._paths.pop();
    this._redraw();
  },

  clearCanvas() {
    if (this._paths.length === 0) return;
    wx.showModal({
      title: '清除全部',
      content: '确定清除所有标注？',
      success: (res) => {
        if (res.confirm) {
          this._paths = [];
          this._redraw();
        }
      }
    });
  },

  saveAnnotated() {
    if (!this._canvas) return;
    wx.showLoading({ title: '保存中...' });

    const query = wx.createSelectorQuery();
    query.select('#draw-canvas').fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0] || !res[0].node) {
        wx.hideLoading();
        wx.showToast({ title: '保存失败', icon: 'none' });
        return;
      }

      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;

      // 创建离屏 canvas 合成图片+标注
      const offscreen = canvas.createCanvas();
      const img = canvas.createImage();
      const offW = this.data.canvasW;
      const offH = this.data.canvasH;
      offscreen.width = offW * dpr;
      offscreen.height = offH * dpr;
      const offCtx = offscreen.getContext('2d');
      offCtx.scale(dpr, dpr);

      img.onload = () => {
        // 画原图
        offCtx.drawImage(img, 0, 0, offW, offH);
        // 画标注
        for (const path of this._paths) {
          if (path.points.length < 2) continue;
          offCtx.beginPath();
          offCtx.strokeStyle = path.color;
          offCtx.lineWidth = path.width;
          offCtx.lineCap = 'round';
          offCtx.lineJoin = 'round';
          offCtx.globalAlpha = 0.85;
          offCtx.moveTo(path.points[0].x, path.points[0].y);
          for (let i = 1; i < path.points.length; i++) {
            offCtx.lineTo(path.points[i].x, path.points[i].y);
          }
          offCtx.stroke();
          offCtx.globalAlpha = 1;
        }

        // 导出
        wx.canvasToTempFilePath({
          canvas: offscreen,
          fileType: 'jpg',
          quality: 0.9,
          success: (r) => {
            wx.hideLoading();
            // 回调通知上一页
            const cb = app.globalData._annotateCallback;
            if (typeof cb === 'function') {
              cb(r.tempFilePath, this._photoIndex, this._stepField);
              app.globalData._annotateCallback = null;
            }
            wx.showToast({ title: '已保存', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 800);
          },
          fail: (err) => {
            wx.hideLoading();
            console.error('[Annotate] Export failed:', JSON.stringify(err));
            wx.showToast({ title: '导出失败', icon: 'none' });
          }
        }, this);
      };

      img.onerror = () => {
        wx.hideLoading();
        wx.showToast({ title: '图片加载失败', icon: 'none' });
      };

      img.src = this.data.imageSrc;
    });
  },
});

