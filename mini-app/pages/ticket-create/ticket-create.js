// pages/ticket-create/ticket-create.js
const app = getApp();

Page({
  data: {
    form: {
      title: '',
      type: 'FAULT_REPAIR',
      priority: 'NORMAL',
      deviceId: '',
      description: '',
      assigneeId: '',
    },
    searchKeyword: '',
    searchResults: [],
    selectedDevice: null,
    showSearchPanel: false,
    typeIndex: 0,
    priorityIndex: 1,
    typeOptions: [
      { value: 'FAULT_REPAIR', label: '故障维修' },
      { value: 'REGULAR_MAINT', label: '定期维护' },
      { value: 'EMERGENCY', label: '紧急抢修' },
      { value: 'INSPECTION', label: '巡检' },
      { value: 'UPGRADE', label: '升级改造' },
      { value: 'NEW_BUILD', label: '新建建设' },
      { value: 'OTHER', label: '其他' },
    ],
    priorityOptions: [
      { value: 'LOW', label: '低' },
      { value: 'NORMAL', label: '普通' },
      { value: 'HIGH', label: '高' },
      { value: 'URGENT', label: '紧急' },
    ],
    photos: [],
    submitting: false,
    yesterdayHint: false,
    // 负责人
    users: [],
    assigneeIndex: -1,
  },

  onLoad() {
    this._requestCameraAuth();
    // Load Chinese font for canvas watermark
    this._loadLocationInfo();
    this._loadUsers();
  },

  onUnload() {
    this._cleanAllTempFiles();
  },

  // 加载用户列表（负责人选择）
  async _loadUsers() {
    try {
      const res = await app.request({ url: '/users', data: { pageSize: 100 } });
      const users = (res.data.list || []).filter(u => u.isActive !== false);
      this.setData({ users });
    } catch(e) { console.error('_loadUsers error:', e); }
  },

  onAssigneeChange(e) {
    const idx = Number(e.detail.value);
    const user = this.data.users[idx];
    this.setData({
      assigneeIndex: idx,
      'form.assigneeId': user ? user.id : '',
    });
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

  _cachedWmInfo: null,
  _loadingLocation: false,

  _loadLocationInfo() {
    if (this._loadingLocation) return;
    this._loadingLocation = true;
    const userInfo = app.globalData.userInfo || {};
    const baseInfo = { deviceName: '', userName: userInfo.realName || '' };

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
            fail: () => { this._cachedWmInfo = baseInfo; this._loadingLocation = false; },
          });
        },
        fail: () => { this._cachedWmInfo = baseInfo; this._loadingLocation = false; },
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

  onSearchInput(e) {
    const kw = e.detail.value;
    this.setData({ searchKeyword: kw, showSearchPanel: true });
    if (kw.length >= 1) this.searchDevices(kw);
    else this.setData({ searchResults: [] });
  },

  async searchDevices(keyword) {
    try {
      const res = await app.request({ url: '/devices/search', data: { keyword } });
      this.setData({ searchResults: res.data || [] });
    } catch(e) { console.error('searchDevices error:', e); }
  },

  onSelectDevice(e) {
    var idx = e.currentTarget.dataset.idx;
    var device = this.data.searchResults[idx];
    var desc = this.data.form.description || '';
    if (!desc && device) {
      var parts = [];
      if (device.location) parts.push('位置: ' + device.location);
      if (device.model) parts.push('型号: ' + device.model);
      if (device.ipAddress) parts.push('IP: ' + device.ipAddress);
      if (parts.length > 0) desc = '【设备信息】\n' + parts.join('\n') + '\n\n';
    }
    this.setData({
      selectedDevice: device,
      'form.title': device.name,
      'form.deviceId': device.id,
      'form.description': desc,
      showSearchPanel: false,
      searchKeyword: device.name,
      yesterdayHint: false,
    });
    if (this._cachedWmInfo) this._cachedWmInfo.deviceName = device.name || '';
    // 查询昨日工单并自动填充
    this._checkYesterdayTickets(device.id);
  },

  _checkYesterdayTickets: function(deviceId) {
    var that = this;
    if (!deviceId) { that.setData({ yesterdayHint: false }); return; }
    app.request({ url: '/tickets/yesterday-tickets', data: { deviceId: deviceId } }).then(function(res) {
      var tickets = res.data || [];
      if (tickets.length === 0) { that.setData({ yesterdayHint: false }); return; }
      var parts = [];
      for (var i = 0; i < tickets.length; i++) {
        var t = tickets[i];
        var ref = '【昨日回单参考 - ' + t.ticketNo + '】';
        if (t.solution) {
          parts.push(ref + '\n' + t.solution);
        } else if (t.description) {
          parts.push(ref + '\n' + t.description);
        }
      }
      if (parts.length > 0) {
        var appendix = '\n\n' + parts.join('\n\n');
        var currentDesc = that.data.form.description || '';
        if (!currentDesc) {
          var first = tickets[0];
          that.setData({ 'form.description': (first.description || first.title) + appendix });
        } else {
          that.setData({ 'form.description': currentDesc + appendix });
        }
        that.setData({ yesterdayHint: true });
        wx.showToast({ title: '已自动填充昨日回单', icon: 'none', duration: 2000 });
      }
    }).catch(function() {});
  },

  clearDevice() {
    this.setData({ selectedDevice: null, 'form.deviceId': '', searchKeyword: '', searchResults: [], yesterdayHint: false });
    if (this._cachedWmInfo) this._cachedWmInfo.deviceName = '';
  },

  onTitleInput(e) {
    this.setData({ 'form.title': e.detail.value });
    const kw = e.detail.value;
    if (kw.length >= 1) { this.setData({ showSearchPanel: true }); this.searchDevices(kw); }
  },

  onTypeChange(e) {
    const idx = e.detail.value;
    this.setData({ typeIndex: idx, 'form.type': this.data.typeOptions[idx].value });
  },

  onPriorityChange(e) {
    const idx = e.detail.value;
    this.setData({ priorityIndex: idx, 'form.priority': this.data.priorityOptions[idx].value });
  },

  
  hideSearch() { setTimeout(() => this.setData({ showSearchPanel: false }), 200); },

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
            const MAX_SIZE = 1280;
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > MAX_SIZE || h > MAX_SIZE) { const s = MAX_SIZE / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
            canvas.width = w; canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);
            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const timeStr = now.getFullYear() + '-' + pad(now.getMonth()+1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
            const trunc = (s, max) => (s && s.length > max) ? s.substring(0, max) + '..' : (s || '');
            const info = this._cachedWmInfo || {};
            const lines = [
              '设备名称: ' + (trunc(info.deviceName || this.data.form.title, 20) || '—'),
              '时间: ' + timeStr,
              '经纬度: ' + (info.latitude ? info.latitude.toFixed(6) + ', ' + info.longitude.toFixed(6) : '—'),
              '地址: ' + (trunc(info.locationName, 20) || '—'),
              '操作人: ' + (trunc(info.userName, 10) || '—'),
            ];
            const fontSize = Math.max(Math.round(w * 0.028), 14);
            const barH = Math.round(fontSize * (lines.length + 1) * 1.4 + 20);
            ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, h - barH, w, barH);
            ctx.fillStyle = '#fff'; ctx.font = fontSize + 'px sans-serif'; ctx.textBaseline = 'top';
            const padding = Math.round(fontSize * 0.8);
            let y = h - barH + Math.round(fontSize * 0.6);
            for (const line of lines) { ctx.fillText(line, padding, y); y += Math.round(fontSize * 1.4); }
            wx.canvasToTempFilePath({ canvas, fileType: 'jpg', quality: 0.85, success: (r) => resolve(r.tempFilePath), fail: () => resolve(filePath) }, this);
          } catch(e) { resolve(filePath); }
        };
        img.onerror = () => resolve(filePath);
        img.src = filePath;
      });
    });
  },

  async takePhoto() {
    const remain = 9 - this.data.photos.length;
    if (remain <= 0) { wx.showToast({ title: '最多9张', icon: 'none' }); return; }
    try {
      const res = await wx.chooseMedia({ count: remain, mediaType: ['image'], sourceType: ['camera'], camera: 'back' });
      let photos = [...this.data.photos];
      const baseIdx = photos.length;
      for (const f of res.tempFiles) photos.push(f.tempFilePath);
      this.setData({ photos });
      for (let i = baseIdx; i < photos.length; i++) { try { const wm = await this.addWatermark(photos[i]); if (wm !== photos[i]) photos[i] = wm; } catch(err) { console.error('Error:', err); } }
      this.setData({ photos: [...photos] });
    } catch(e) { if (e.errMsg && e.errMsg.indexOf('cancel') === -1) wx.showToast({ title: '拍照失败', icon: 'none' }); }
  },

  removePhoto(e) { const idx = e.currentTarget.dataset.idx; const photos = [...this.data.photos]; const removed = photos.splice(idx, 1)[0]; this.setData({ photos }); this._cleanTempFile(removed); },
  previewImage(e) { wx.previewImage({ urls: this.data.photos, current: e.currentTarget.dataset.src }); },

  // 清理临时文件
  _cleanTempFile(path) {
    if (!path) return;
    try { wx.getFileSystemManager().unlink({ filePath: path, fail: () => {} }); } catch(e) { console.error('Error:', e); }
  },
  _cleanAllTempFiles() {
    for (const p of this.data.photos) this._cleanTempFile(p);
  },

  async uploadPhotos(filePaths) {
    const urls = [];
    for (const fp of filePaths) {
      const result = await new Promise((resolve, reject) => {
        wx.uploadFile({
          url: app.globalData.API_BASE + '/upload', filePath: fp, name: 'files',
          header: { Authorization: 'Bearer ' + app.globalData.token },
          success: (res) => { try { const d = JSON.parse(res.data); if (d.code === 0) resolve(d.data); else reject(new Error(d.message)); } catch(e) { reject(e); } },
          fail: (err) => reject(err),
        });
      });
      urls.push(...result);
    }
    return urls;
  },

  async handleSubmit() {
    const { title, description } = this.data.form;
            if (!title) { wx.showToast({ title: '请输入工单标题', icon: 'none' }); return; }
    if (!description && this.data.form.type !== 'NEW_BUILD') { wx.showToast({ title: '请输入问题描述', icon: 'none' }); return; }
    this.setData({ submitting: true });
    try {
      let photoUrls = [];
      if (this.data.photos.length > 0) photoUrls = await this.uploadPhotos(this.data.photos);
      const submitData = { ...this.data.form, photos: photoUrls };
      // 空字符串转 undefined，避免 Prisma 外键约束违反
      if (!submitData.deviceId) delete submitData.deviceId;
      if (!submitData.assigneeId) delete submitData.assigneeId;
      const res = await app.request({
        url: '/tickets', method: 'POST',
        data: submitData,
      });
      if (this.data.form.type === 'NEW_BUILD' && res.data?.id) {
        this._cleanAllTempFiles();
        wx.redirectTo({ url: '/pages/ticket-steps/ticket-steps?id=' + res.data.id }); return;
      }
      wx.showToast({ title: '创建成功', icon: 'success' });
      this._cleanAllTempFiles();
      setTimeout(() => wx.navigateBack(), 1000);
    } catch(err) {
      console.error('[handleSubmit] error:', JSON.stringify(err));
      wx.showToast({ title: err.message || '创建失败，请重试', icon: 'none', duration: 3000 });
    } finally { this.setData({ submitting: false }); }
  },

  // ========== 智能建议 ==========
  _suggestTimer: null,
  onDescriptionInput(e) {
    const val = e.detail.value;
    this.setData({ 'form.description': val });
    // Debounce: 800ms 后触发 AI 建议
    if (this._suggestTimer) clearTimeout(this._suggestTimer);
    if (val.length < 4) return;
    this._suggestTimer = setTimeout(() => this._fetchSuggest(val), 800);
  },
  
  async _fetchSuggest(desc) {
    try {
      const app = getApp();
      const r = await new Promise((resolve, reject) => {
        wx.request({
          url: app.globalData.API_BASE + '/tickets/suggest',
          method: 'POST',
          header: { Authorization: 'Bearer ' + wx.getStorageSync('token') },
          data: { description: desc },
          success: resolve, fail: reject
        });
      });
      if (r.data.code !== 0) return;
      const s = r.data.data;
      
      // 更新类型和优先级
      const typeIdx = this.data.typeOptions.findIndex(t => t.value === s.type);
      const prioIdx = this.data.priorityOptions.findIndex(p => p.value === s.priority);
      
      const updates = {};
      if (typeIdx >= 0) {
        updates.typeIndex = typeIdx;
        updates['form.type'] = s.type;
      }
      if (prioIdx >= 0) {
        updates.priorityIndex = prioIdx;
        updates['form.priority'] = s.priority;
      }
      this.setData(updates);
      
      // 匹配到设备则自动填充
      if (s.matchedDevices && s.matchedDevices.length === 1) {
        const d = s.matchedDevices[0];
        this.setData({
          selectedDevice: d,
          'form.deviceId': d.id,
          searchKeyword: d.name,
          showSearchPanel: false,
        });
        wx.showToast({ title: '已智能匹配设备', icon: 'none', duration: 1500 });
      } else if (s.matchedDevices && s.matchedDevices.length > 1) {
        this.setData({ searchResults: s.matchedDevices, showSearchPanel: true });
        wx.showToast({ title: '找到 ' + s.matchedDevices.length + ' 个匹配设备', icon: 'none' });
      }
      
      // 推荐处理人
      if (s.suggestedAssignee) {
        this.setData({
          'form.assigneeId': s.suggestedAssignee.id,
          suggestedAssigneeName: s.suggestedAssignee.realName || s.suggestedAssignee.username,
        });
      }
    } catch(e) { console.error('Error:', e); }
  },

  // 标注照片
  annotatePhoto(e) {
    const idx = e.currentTarget.dataset.idx;
    const photos = this.data.photos || [];
    if (!photos || idx >= photos.length) return;
    const src = photos[idx];
    const self = this;
    getApp().globalData._annotateCallback = function(newPath, photoIdx) {
      const arr = [...(self.data.photos || [])];
      if (photoIdx >= 0 && photoIdx < arr.length) {
        arr[photoIdx] = newPath;
        self.setData({ photos: arr });
      }
    };
    wx.navigateTo({
      url: '/pages/photo-annotate/photo-annotate?src=' + encodeURIComponent(src) + '&idx=' + idx
    });
  },

});
