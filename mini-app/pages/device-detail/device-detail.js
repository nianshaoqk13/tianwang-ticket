const app = getApp();
const statusMap = { ONLINE: "在线", OFFLINE: "待新建", FAULT: "故障", MAINTENANCE: "维护中", DECOMMISSIONED: "已停用" };
const statusColor = { ONLINE: "#67c23a", OFFLINE: "#909399", FAULT: "#f56c6c", MAINTENANCE: "#e6a23c", DECOMMISSIONED: "#909399" };

const BASE_FIELDS = {
  code: "编号", type: "类型", location: "位置", status: "状态",
  ipAddress: "IP地址", manufacturer: "品牌", model: "型号",
  installDate: "安装日期", lastCheckAt: "最近巡检", categoryName: "设备分类",
  remark: "备注",
};

const PT_TEXT = { open_meter: "开表", negotiate: "协商用电", other: "其他" };

const SKIP = new Set(["id", "name", "longitude", "latitude", "createdAt", "updatedAt",
  "statusColor", "statusText", "statusColorVal",
  "categoryId", "category", "tickets", "_count",
  "cableMeters", "powerType", "meterNo", "contactName", "contactPhone", "poleInstalled",
  "referencePhoto", "powerPhoto"]);

Page({
  data: { device: null, loading: false, baseFields: [], buildFields: [], showBuildInfo: false, hasActiveTicket: false, calibrating: false, ticketHistory: [], historyStats: null, showHistory: false },

  onLoad(options) {
    if (options.id) { this.deviceId = options.id; this.loadDetail(); }
    this._warmupCanvas();
  },
  onShow() { if (this.deviceId) this.loadDetail(); },

  // 预热 Canvas 节点（页面加载后立即获取，避免拍照时节点未就绪）
  _wmCanvas: null,
  _wmCtx: null,
  _warmupCanvas() {
    setTimeout(() => {
      const query = wx.createSelectorQuery();
      query.select('#wm-canvas').fields({ node: true, size: true }).exec((res) => {
        if (res && res[0] && res[0].node) {
          this._wmCanvas = res[0].node;
          this._wmCtx = this._wmCanvas.getContext('2d');
          console.log('[WM] Canvas 预热成功');
        } else {
          console.warn('[WM] Canvas 预热失败，将在拍照时重试');
        }
      });
    }, 500);
  },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: "/devices/" + this.deviceId });
      const d = res.data;
      d.statusText = statusMap[d.status] || d.status;
      d.statusColorVal = statusColor[d.status] || "#909399";

      const baseFields = [];
      for (const key of Object.keys(d)) {
        if (SKIP.has(key)) continue;
        let label = BASE_FIELDS[key];
        let value = d[key];
        if (value === null || value === undefined || value === "") continue;
        if (typeof value === "object") continue;
        if (!label) label = key.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase());
        if (key === "status") value = statusMap[value] || value;
        else if (key === "installDate" || key === "lastCheckAt") value = value ? value.split("T")[0] : "";
        baseFields.push({ key, label, value: String(value), isStatus: key === "status" });
      }

      if (d.category) {
        const catName = d.category.name || (d.category.region + " - " + (d.category.project || ""));
        if (catName) baseFields.splice(2, 0, { key: "category", label: "设备分类", value: catName, isStatus: false });
      }

      const buildFields = [];
      if (d.cableMeters) buildFields.push({ key: "cableMeters", label: "放线(米)", value: d.cableMeters + "m" });
      if (d.powerType) buildFields.push({ key: "powerType", label: "搭电方式", value: PT_TEXT[d.powerType] || d.powerType });
      if (d.powerType === "open_meter" && d.meterNo) buildFields.push({ key: "meterNo", label: "表号", value: d.meterNo });
      if ((d.powerType === "open_meter" || d.powerType === "negotiate") && d.contactName) buildFields.push({ key: "contactName", label: "联系人", value: d.contactName });
      if ((d.powerType === "open_meter" || d.powerType === "negotiate") && d.contactPhone) buildFields.push({ key: "contactPhone", label: "联系方式", value: d.contactPhone });
      if (d.poleInstalled) buildFields.push({ key: "poleInstalled", label: "立杆", value: "已立杆" });

      const IMG_BASE = app.globalData.API_BASE.replace('/api', '');
      if (d.referencePhoto && !d.referencePhoto.startsWith('http')) d.referencePhoto = IMG_BASE + d.referencePhoto;
      if (d.powerPhoto && !d.powerPhoto.startsWith('http')) d.powerPhoto = IMG_BASE + d.powerPhoto;

      // Restore pending photos (taken but not yet uploaded)
      if (!d.referencePhoto) {
        const pending = this._loadPendingPhoto('reference');
        if (pending) d.referencePhoto = pending;
      }
      if (!d.powerPhoto) {
        const pending = this._loadPendingPhoto('power');
        if (pending) d.powerPhoto = pending;
      }

      const hasActiveTicket = d.tickets && d.tickets.length > 0;
      this.setData({ device: d, baseFields, buildFields, showBuildInfo: buildFields.length > 0, hasActiveTicket });
    } catch(e) {
      wx.showToast({ title: "加载失败", icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },

  goMap() {
    const d = this.data.device;
    if (!d.latitude) { wx.showToast({ title: "无坐标", icon: "none" }); return; }
    wx.openLocation({ latitude: d.latitude, longitude: d.longitude, name: d.name, address: d.location || "", scale: 18 });
  },
  createTicket() {
    wx.navigateTo({ url: "/pages/ticket-create/ticket-create?deviceId=" + this.deviceId + "&deviceName=" + this.data.device.name });
  },
  editDevice() {
    wx.navigateTo({ url: "/pages/device-edit/device-edit?id=" + this.deviceId });
  },

  goTicketDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: "/pages/ticket-detail/ticket-detail?id=" + id });
  },

  toggleHistory() {
    if (this.data.showHistory) {
      this.setData({ showHistory: false });
      return;
    }
    this.setData({ showHistory: true });
    if (this.data.ticketHistory.length === 0) this.loadHistory();
  },

  async loadHistory() {
    try {
      const statusMap = { PENDING:'待处理', ASSIGNED:'已指派', IN_PROGRESS:'处理中', PENDING_REVIEW:'待审核', CLOSED:'已关闭', REOPENED:'已重开', LINK_PENDING:'链路待确认' };
      const typeMap = { FAULT_REPAIR:'故障维修', REGULAR_MAINT:'定期维护', EMERGENCY:'紧急抢修', INSPECTION:'巡检', UPGRADE:'升级改造', NEW_BUILD:'新建建设', OTHER:'其他' };
      const res = await app.request({ url: '/tickets?page=1&pageSize=50&deviceId=' + this.deviceId });
      const list = (res.data && res.data.list) ? res.data.list.map(t => ({
        ...t,
        statusText: statusMap[t.status] || t.status,
        typeText: typeMap[t.type] || t.type,
        timeStr: t.createdAt ? t.createdAt.substring(0, 16) : '',
      })) : [];
      const stats = {
        totalTickets: res.data ? res.data.total : 0,
        openTickets: list.filter(t => !['CLOSED'].includes(t.status)).length,
        avgRepairHours: '—',
      };
      this.setData({ ticketHistory: list, historyStats: stats, showHistory: true });
    } catch(e) {
      console.error('loadHistory error:', e);
    }
  },

  // ===== 水印 =====
  _cachedWmInfo: null,

  _savePendingPhoto(type) {
    const val = type === 'reference' ? this.data.device?.referencePhoto : this.data.device?.powerPhoto;
    if (val && !val.startsWith('wxfile://')) return; // Already a server URL, no need to save
    try { wx.setStorageSync('pending_device_photo_' + this.deviceId + '_' + type, val || ''); } catch(e) {}
  },
  _loadPendingPhoto(type) {
    try {
      const saved = wx.getStorageSync('pending_device_photo_' + this.deviceId + '_' + type);
      if (saved) return saved;
    } catch(e) {}
    return null;
  },
  _clearPendingPhoto(type) {
    try { wx.removeStorageSync('pending_device_photo_' + this.deviceId + '_' + type); } catch(e) {}
  },

  _loadLocationInfo() {
    const d = this.data.device || {};
    const userInfo = app.globalData.userInfo || {};
    const baseInfo = { deviceName: d.name || '', userName: userInfo.realName || '' };
    wx.getLocation({
      type: 'gcj02',
      success: (loc) => {
        baseInfo.latitude = loc.latitude;
        baseInfo.longitude = loc.longitude;
        wx.request({
          url: app.globalData.API_BASE + '/location/reverse-geocode',
          data: { longitude: loc.longitude, latitude: loc.latitude },
          success: (res) => {
            if (res.data && res.data.code === 0 && res.data.data) baseInfo.locationName = res.data.data.address || '';
            this._cachedWmInfo = baseInfo;
          },
          fail: () => { this._cachedWmInfo = baseInfo; },
        });
      },
      fail: () => { this._cachedWmInfo = baseInfo; },
    });
  },

  addWatermark(filePath) {
    return new Promise((resolve) => {
      // 优先使用预热好的 canvas
      let canvas = this._wmCanvas;
      let ctx = this._wmCtx;

      const doWatermark = (canvas, ctx) => {
        if (!canvas || !ctx) {
          console.warn('[WM] Canvas 不可用，返回原图');
          resolve(filePath);
          return;
        }
        const img = canvas.createImage();
        img.onload = () => {
          try {
            const MAX = 1280;
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > MAX || h > MAX) { const s = MAX / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);

            const now = new Date();
            const pad = n => String(n).padStart(2, '0');
            const timeStr = now.getFullYear() + '-' + pad(now.getMonth()+1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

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

            ctx.fillStyle = 'rgba(0,0,0,0.55)';
            ctx.fillRect(0, h - barH, w, barH);

            ctx.fillStyle = '#fff';
            ctx.font = fontSize + 'px TianWangFont, sans-serif';
            ctx.textBaseline = 'top';
            const padding = Math.round(fontSize * 0.8);
            let y = h - barH + Math.round(fontSize * 0.6);
            for (const line of lines) {
              ctx.fillText(line, padding, y);
              y += Math.round(fontSize * 1.4);
            }

            wx.canvasToTempFilePath({
              canvas: canvas,
              fileType: 'jpg',
              quality: 0.85,
              success: r => {
                console.log('[WM] 水印生成成功');
                resolve(r.tempFilePath);
              },
              fail: (err) => {
                console.error('[WM] 导出失败:', JSON.stringify(err));
                resolve(filePath);
              },
            }, this);
          } catch(e) {
            console.error('[WM] 绘制异常:', e.message);
            resolve(filePath);
          }
        };
        img.onerror = (err) => {
          console.error('[WM] 图片加载失败:', filePath, JSON.stringify(err));
          resolve(filePath);
        };
        img.src = filePath;
      };

      if (canvas && ctx) {
        doWatermark(canvas, ctx);
      } else {
        // 预热失败，重新获取
        console.log('[WM] 重新获取 Canvas 节点');
        const query = wx.createSelectorQuery();
        query.select('#wm-canvas').fields({ node: true, size: true }).exec((res) => {
          if (res && res[0] && res[0].node) {
            this._wmCanvas = res[0].node;
            this._wmCtx = this._wmCanvas.getContext('2d');
            doWatermark(this._wmCanvas, this._wmCtx);
          } else {
            console.error('[WM] Canvas 节点获取失败');
            resolve(filePath);
          }
        });
      }
    });
  },

  async takePhoto(e) {
    const type = e.currentTarget.dataset.type;
    try {
      const res = await wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['camera'], camera: 'back' });
      let path = res.tempFiles[0].tempFilePath;
      wx.showLoading({ title: '处理中...' });
      // 先加载位置信息，再加水印
      await new Promise(r => {
        if (this._cachedWmInfo) { r(); return; }
        this._loadLocationInfo();
        setTimeout(r, 1000);
      });
      path = await this.addWatermark(path);
      // Save to local first so it persists if user navigates away
      const field = type === 'reference' ? 'referencePhoto' : 'powerPhoto';
      this.setData({ ['device.' + field]: path });
      this._savePendingPhoto(type);
      await this._uploadAndSave(type, path);
      wx.hideLoading();
    } catch(e) {
      wx.hideLoading();
      if (!e.errMsg || !e.errMsg.includes('cancel')) wx.showToast({ title: '拍照失败', icon: 'none' });
    }
  },

  retakePhoto(e) {
    const type = e.currentTarget.dataset.type;
    wx.showActionSheet({
      itemList: ['重新拍照', '从相册选择'],
      success: async (res) => {
        const sourceType = res.tapIndex === 0 ? ['camera'] : ['album'];
        try {
          const media = await wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType });
          let path = media.tempFiles[0].tempFilePath;
          wx.showLoading({ title: '处理中...' });
          await new Promise(r => {
            if (this._cachedWmInfo) { r(); return; }
            this._loadLocationInfo();
            setTimeout(r, 1000);
          });
          path = await this.addWatermark(path);
          const field = type === 'reference' ? 'referencePhoto' : 'powerPhoto';
          this.setData({ ['device.' + field]: path });
          this._savePendingPhoto(type);
          await this._uploadAndSave(type, path);
          wx.hideLoading();
        } catch(e) {
          wx.hideLoading();
          if (!e.errMsg || !e.errMsg.includes('cancel')) wx.showToast({ title: '操作失败', icon: 'none' });
        }
      },
    });
  },

  previewPhoto(e) {
    const type = e.currentTarget.dataset.type;
    const d = this.data.device;
    const url = type === 'reference' ? d.referencePhoto : d.powerPhoto;
    if (url) wx.previewImage({ current: url, urls: [url] });
  },

  calibrateLocation() {
    wx.showModal({
      title: '校准经纬度',
      content: '将使用您当前GPS位置更新设备经纬度，确认？',
      success: (res) => {
        if (!res.confirm) return;
        this.setData({ calibrating: true });
        wx.getLocation({
          type: 'gcj02',
          success: (loc) => {
            // 二次确认：展示实际坐标
            wx.showModal({
              title: '确认更新坐标',
              content: '经度: ' + loc.longitude.toFixed(6) + '\n纬度: ' + loc.latitude.toFixed(6) + '\n\n确认更新设备位置？',
              success: async (res2) => {
                if (!res2.confirm) { this.setData({ calibrating: false }); return; }
                try {
                  await app.request({
                    url: '/devices/' + this.deviceId + '/photos',
                    method: 'PUT',
                    data: { longitude: loc.longitude, latitude: loc.latitude },
                  });
                  wx.showToast({ title: '校准成功', icon: 'success' });
                  this.loadDetail();
                } catch(e) { wx.showToast({ title: '校准失败', icon: 'none' }); }
                finally { this.setData({ calibrating: false }); }
              },
            });
          },
          fail: () => { wx.showToast({ title: '获取位置失败', icon: 'none' }); this.setData({ calibrating: false }); },
        });
      },
    });
  },

  _uploadAndSave(type, filePath) {
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: app.globalData.API_BASE + '/upload',
        filePath,
        name: 'files',
        header: { Authorization: 'Bearer ' + app.globalData.token },
        success: (res) => {
          try {
            const data = JSON.parse(res.data);
            if (data.data && data.data.length > 0) {
              const photoUrl = data.data[0];
              const field = type === 'reference' ? 'referencePhoto' : 'powerPhoto';
              app.request({
                url: '/devices/' + this.deviceId + '/photos',
                method: 'PUT',
                data: { [field]: photoUrl },
              }).then(() => {
                this._clearPendingPhoto(type);
                wx.showToast({ title: '上传成功', icon: 'success' });
                this.loadDetail();
                resolve();
              }).catch(() => {
                wx.showToast({ title: '保存失败', icon: 'none' });
                reject();
              });
            } else { reject(); }
          } catch(e) { reject(); }
        },
        fail: () => { wx.showToast({ title: '上传失败', icon: 'none' }); reject(); },
      });
    });
  },
});
