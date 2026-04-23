const app = getApp();
const statusMap = { ONLINE: "在线", OFFLINE: "待新建", FAULT: "故障", MAINTENANCE: "维护中", DECOMMISSIONED: "已停用" };
const statusColor = { ONLINE: "#67c23a", OFFLINE: "#909399", FAULT: "#f56c6c", MAINTENANCE: "#e6a23c", DECOMMISSIONED: "#909399" };

// 基础信息字段
const BASE_FIELDS = {
  code: "编号", type: "类型", location: "位置", status: "状态",
  ipAddress: "IP地址", manufacturer: "品牌", model: "型号",
  installDate: "安装日期", lastCheckAt: "最近巡检", categoryName: "设备分类",
  remark: "备注",
};

// 搭电方式文本
const PT_TEXT = { open_meter: "开表", negotiate: "协商用电", other: "其他" };

const SKIP = new Set(["id", "name", "longitude", "latitude", "createdAt", "updatedAt",
  "statusColor", "statusText", "statusColorVal", "statusText",
  "categoryId", "category", "tickets", "_count",
  "cableMeters", "powerType", "meterNo", "contactName", "contactPhone", "poleInstalled",
  "referencePhoto", "powerPhoto"]);

Page({
  data: { device: null, loading: false, baseFields: [], buildFields: [], showBuildInfo: false, hasActiveTicket: false, calibrating: false },

  onLoad(options) { if (options.id) { this.deviceId = options.id; this.loadDetail(); } },
  onShow() { if (this.deviceId) this.loadDetail(); },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: "/devices/" + this.deviceId });
      const d = res.data;
      d.statusText = statusMap[d.status] || d.status;
      d.statusColorVal = statusColor[d.status] || "#909399";

      // 基础字段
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

      // 设备分类
      if (d.category) {
        const catName = d.category.name || (d.category.region + " - " + (d.category.project || ""));
        if (catName) baseFields.splice(2, 0, { key: "category", label: "设备分类", value: catName, isStatus: false });
      }

      // 搭电相关字段（条件显示）
      const buildFields = [];
      if (d.cableMeters) buildFields.push({ key: "cableMeters", label: "放线(米)", value: d.cableMeters + "m" });
      if (d.powerType) buildFields.push({ key: "powerType", label: "搭电方式", value: PT_TEXT[d.powerType] || d.powerType });
      if (d.powerType === "open_meter" && d.meterNo) buildFields.push({ key: "meterNo", label: "表号", value: d.meterNo });
      if ((d.powerType === "open_meter" || d.powerType === "negotiate") && d.contactName) buildFields.push({ key: "contactName", label: "联系人", value: d.contactName });
      if ((d.powerType === "open_meter" || d.powerType === "negotiate") && d.contactPhone) buildFields.push({ key: "contactPhone", label: "联系方式", value: d.contactPhone });
      if (d.poleInstalled) buildFields.push({ key: "poleInstalled", label: "立杆", value: "已立杆" });

      // Prefix photo URLs
      const IMG_BASE = app.globalData.API_BASE.replace('/api', '');
      if (d.referencePhoto && !d.referencePhoto.startsWith('http')) d.referencePhoto = IMG_BASE + d.referencePhoto;
      if (d.powerPhoto && !d.powerPhoto.startsWith('http')) d.powerPhoto = IMG_BASE + d.powerPhoto;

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
  // ===== 设备照片功能 =====
  _cachedWmInfo: null,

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
      const query = wx.createSelectorQuery();
      query.select('#wm-canvas').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0] || !res[0].node) { resolve(filePath); return; }
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();
        img.onload = () => {
          try {
            const MAX = 1280;
            let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            if (w > MAX || h > MAX) { const s = MAX / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
            canvas.width = w; canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);
            const now = new Date();
            const pad = n => String(n).padStart(2, '0');
            const timeStr = now.getFullYear() + '-' + pad(now.getMonth()+1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
            const info = this._cachedWmInfo || {};
            const lines = ['设备: ' + (info.deviceName || '—'), '时间: ' + timeStr, '地点: ' + (info.locationName || '—'), '操作人: ' + (info.userName || '—')];
            const fontSize = Math.max(Math.round(w * 0.028), 14);
            const barH = Math.round(fontSize * (lines.length + 1) * 1.4 + 20);
            ctx.fillStyle = 'rgba(0,0,0,0.55)';
            ctx.fillRect(0, h - barH, w, barH);
            ctx.fillStyle = '#fff';
            ctx.font = fontSize + 'px sans-serif';
            ctx.textBaseline = 'top';
            let y = h - barH + Math.round(fontSize * 0.6);
            for (const line of lines) { ctx.fillText(line, Math.round(fontSize * 0.8), y); y += Math.round(fontSize * 1.4); }
            wx.canvasToTempFilePath({ canvas, fileType: 'jpg', quality: 0.85, success: r => resolve(r.tempFilePath), fail: () => resolve(filePath) }, this);
          } catch(e) { resolve(filePath); }
        };
        img.onerror = () => resolve(filePath);
        img.src = filePath;
      });
    });
  },

  async takePhoto(e) {
    const type = e.currentTarget.dataset.type;
    try {
      const res = await wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['camera'], camera: 'back' });
      let path = res.tempFiles[0].tempFilePath;
      wx.showLoading({ title: '处理中...' });
      path = await this.addWatermark(path);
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
          path = await this.addWatermark(path);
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
          success: async (loc) => {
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