const app = getApp();

const STATUS_TEXT = { ONLINE:'在线', OFFLINE:'待新建', FAULT:'故障', MAINTENANCE:'维护中', DECOMMISSIONED:'已停用' };
const STATUS_COLOR = { ONLINE:'#67c23a', OFFLINE:'#909399', FAULT:'#f56c6c', MAINTENANCE:'#e6a23c', DECOMMISSIONED:'#909399' };
const FIELD_LABELS = {
  code:'编号', type:'类型', location:'位置', address:'地址', status:'状态',
  ipAddress:'IP地址', manufacturer:'品牌', model:'型号', powerType:'搭电',
  cableMeters:'放线(米)', meterNo:'表号', contactName:'联系人', contactPhone:'联系方式',
  poleInstalled:'立杆', remark:'备注', categoryName:'设备分类', currentStep:'建设进度',
};
const SKIP_FIELDS = new Set(['id','name','longitude','latitude','createdAt','updatedAt','statusColor','statusText','categoryId','category','tickets','_count','_cluster','_devices','referencePhoto','powerPhoto']);
const ICON_CACHE = {};

const BOUNDS_CHANGE_THRESHOLD = 0.25;

Page({
  data: {
    latitude: 30.46, longitude: 106.63, scale: 13,
    markers: [],
    searchKeyword: '', searchResults: [], showSearchResult: false,
    filterStatus: '',
    onlineCount:0, faultCount:0, offlineCount:0,
    selectedDevice: null, showDevicePanel: false, deviceFields: [],
    panelRefPhoto: '', panelPowerPhoto: '',
    loading: false,
    areaList: [{id:'',name:'全部区域'}], projectList: [{id:'',name:'全部项目'}],
    areaIndex:0, projectIndex:0, filterAreaId:'', filterProjectId:'',
    totalCount:0, displayCount:0, truncated:false, pickingLocation:false, pickLat:'', pickLng:'',
    step1Count:0, step2Count:0, step3Count:0, step4Count:0,
    filterStep:'',
    statusBarHeight: 44,
    colleagueCircles: [],
    colleagueCount: 0,
    showColleagues: true,
    filterBracketEmpty: false,
    bracketEmptyCount: 0,
    myLatitude: null,
    myLongitude: null,
  },

  onShow() {
    if (!app.globalData.token && !wx.getStorageSync('token')) { wx.redirectTo({url:'/pages/login/login'}); return; }
    const sys = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sys.statusBarHeight || 44 });
    this._rawDevices = [];
    this._lastSelectedIdx = -1;
    this._allCategories = [];
    this._zoomTimer = null;
    this._visibleBounds = null;
    this._currentScale = this.data.scale || 13;
    this._lastFetchedBounds = null;
    this._isFirstLoad = true;
    this._loadSeq = 0;
    const saved = wx.getStorageSync('map_filter') || {};
    this.setData({
      markers:[], showDevicePanel:false, selectedDevice:null, deviceFields:[],
      panelRefPhoto:'', panelPowerPhoto:'',
      filterStatus:'', searchKeyword:'', searchResults:[], showSearchResult:false,
      areaIndex: saved.areaIndex || 0, projectIndex: saved.projectIndex || 0,
      filterAreaId: saved.filterAreaId || '', filterProjectId: saved.filterProjectId || '',
      totalCount:0, displayCount:0, truncated:false, pickingLocation:false, pickLat:'', pickLng:'',
    });
    this._init();
    this._onLoadLocation();
    this._loadColleagues();
    this._colleagueTimer = setInterval(() => this._loadColleagues(), 30000);
  },

  onUnload() {
    if (this._zoomTimer) clearTimeout(this._zoomTimer);
    if (this._locationTimer) clearInterval(this._locationTimer);
    if (this._colleagueTimer) clearInterval(this._colleagueTimer);
  },

  onHide() {
    if (this._locationTimer) clearInterval(this._locationTimer);
    if (this._colleagueTimer) clearInterval(this._colleagueTimer);
  },

  // ========== 位置授权 + 实时跟踪 ==========
  _onLoadLocation() {
    wx.authorize({
      scope: 'scope.userLocation',
      success: () => {
        this._startLocationTracking();
      },
      fail: () => {
        wx.showModal({
          title: '需要位置权限',
          content: '请在设置中允许获取位置',
          success: (res) => {
            if (res.confirm) wx.openSetting();
          }
        });
      }
    });
  },

  _startLocationTracking() {
    // 先立即获取一次
    this._fetchAndCacheLocation();
    // 每10秒更新一次位置
    this._locationTimer = setInterval(() => {
      this._fetchAndCacheLocation();
    }, 10000);
  },

  _fetchAndCacheLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (r) => {
        this.setData({
          myLatitude: r.latitude,
          myLongitude: r.longitude,
        });
        // 同时上报位置
        app.request({
          url: '/users/location',
          method: 'POST',
          data: { latitude: r.latitude, longitude: r.longitude }
        }).catch(() => {});
      },
      fail: (err) => {
        console.warn('[Map] getLocation failed:', err);
        if (this._locationFailCount === undefined) this._locationFailCount = 0;
        this._locationFailCount++;
        if (this._locationFailCount === 1) {
          wx.showToast({ title: '无法获取位置，请检查定位权限', icon: 'none', duration: 3000 });
        }
      },
    });
  },

  onLocate() {
    // 用已缓存的位置居中地图
    if (this.data.myLatitude && this.data.myLongitude) {
      this.setData({
        latitude: this.data.myLatitude,
        longitude: this.data.myLongitude,
        scale: 15,
      });
    } else {
      // 没有缓存则直接获取
      wx.getLocation({
        type: 'gcj02',
        success: (r) => {
          this.setData({
            latitude: r.latitude,
            longitude: r.longitude,
            scale: 15,
            myLatitude: r.latitude,
            myLongitude: r.longitude,
          });
        },
        fail: () => {
          wx.showToast({ title: '无法获取位置', icon: 'none' });
        },
      });
    }
  },

  async _init() {
    await this._loadCategories();
    this._loadStats();
    this._loadMarkers(true);
  },

  async _loadStats() {
    try {
      const res = await app.request({url:'/devices/stats'});
      const d = res.data || {};
      this.setData({ onlineCount:d.online||0, faultCount:d.fault||0, offlineCount:d.offline||0, totalCount:d.total||0 });
    } catch(e){ console.error('_loadStats error:', e); }
    // 加载建设步骤设备数（当前在该步骤的设备）
    try {
      const stepRes = await app.request({url:'/devices/step-counts'});
      const sd = stepRes.data || {};
      this.setData({ step1Count:sd.step1||0, step2Count:sd.step2||0, step3Count:sd.step3||0, step4Count:sd.step4||0 });
    } catch(e) {}
    // 加载支臂为空统计
    try {
      const bracketRes = await app.request({url:'/devices/markers', data:{swLat:0,swLng:0,neLat:90,neLng:180,zoom:1,bracketEmpty:'true'}});
      const bd = bracketRes.data || {};
      this.setData({ bracketEmptyCount: bd.total || 0 });
    } catch(e) {}
  },

  async _loadCategories() {
    try {
      const res = await app.request({url:'/device-categories/regions'});
      const regions = res.data || [];
      this._allCategories = regions;
      const areaList = [{id:'',name:'全部区域'}].concat(regions.map(r=>({id:r.id,name:r.name})));
      let projectList = [{id:'',name:'全部项目'}];
      const savedAreaId = this.data.filterAreaId;
      if (savedAreaId) {
        const area = regions.find(r=>r.id===savedAreaId);
        if (area && area.children) projectList = projectList.concat(area.children.map(c=>({id:c.id,name:c.name})));
      } else {
        regions.forEach(r=>{ if(r.children) projectList=projectList.concat(r.children.map(c=>({id:c.id,name:c.name}))); });
      }
      this.setData({ areaList, projectList });
    } catch(e){ console.error('_loadCategories error:', e); }
  },

  onAreaChange(e) {
    const idx = Number(e.detail.value);
    const areaId = this.data.areaList[idx].id;
    let pl = [{id:'',name:'全部项目'}];
    if (areaId) {
      const area = this._allCategories.find(r=>r.id===areaId);
      if (area && area.children) pl = pl.concat(area.children.map(c=>({id:c.id,name:c.name})));
    } else {
      this._allCategories.forEach(r=>{ if(r.children) pl=pl.concat(r.children.map(c=>({id:c.id,name:c.name}))); });
    }
    this.setData({ areaIndex:idx, projectIndex:0, filterAreaId:areaId, filterProjectId:'', projectList:pl });
    wx.setStorageSync('map_filter', { areaIndex:idx, projectIndex:0, filterAreaId:areaId, filterProjectId:'' });
    this._lastFetchedBounds = null;
    this._mapCentered = false;
    if (this.data.showDevicePanel) {
      this._resetHighlight();
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
    }
    this._loadMarkers(true);
  },

  onProjectChange(e) {
    const idx = Number(e.detail.value);
    this.setData({ projectIndex:idx, filterProjectId:this.data.projectList[idx].id });
    wx.setStorageSync('map_filter', { areaIndex:this.data.areaIndex, projectIndex:idx, filterAreaId:this.data.filterAreaId, filterProjectId:this.data.projectList[idx].id });
    this._lastFetchedBounds = null;
    this._mapCentered = false;
    if (this.data.showDevicePanel) {
      this._resetHighlight();
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
    }
    this._loadMarkers(true);
  },

  _getBounds() {
    return new Promise((resolve) => {
      if (this._visibleBounds) { resolve(this._visibleBounds); return; }
      const ctx = wx.createMapContext('deviceMap', this);
      ctx.getRegion({
        success: (r) => {
          if (r.swlocation && r.nelocation) {
            const b = {
              swLat: r.swlocation.latitude, swLng: r.swlocation.longitude,
              neLat: r.nelocation.latitude, neLng: r.nelocation.longitude,
            };
            this._visibleBounds = b;
            resolve(b);
          } else { resolve(null); }
        },
        fail: () => resolve(null),
      });
    });
  },

  _boundsChangedEnough(newBounds) {
    const old = this._lastFetchedBounds;
    if (!old) return true;
    const latRange = old.neLat - old.swLat;
    const lngRange = old.neLng - old.swLng;
    if (latRange <= 0 || lngRange <= 0) return true;
    const latShift = Math.abs(newBounds.swLat - old.swLat) + Math.abs(newBounds.neLat - old.neLat);
    const lngShift = Math.abs(newBounds.swLng - old.swLng) + Math.abs(newBounds.neLng - old.neLng);
    return (latShift / latRange > BOUNDS_CHANGE_THRESHOLD) || (lngShift / lngRange > BOUNDS_CHANGE_THRESHOLD);
  },

  // ===== 服务端聚合 + 请求缓存 =====
  // ===== 服务端聚合 + 请求缓存 =====
  async _loadMarkers(forceShowLoading) {
    const seq = ++this._loadSeq;

    if (forceShowLoading || this._isFirstLoad) {
      this.setData({ loading: true });
    }

    if (this.data.showDevicePanel) {
      this.setData({ loading: false });
      return;
    }
    this._lastSelectedIdx = -1;

    let bounds = await this._getBounds();
    if (!bounds) {
      this._boundsRetryCount = (this._boundsRetryCount || 0) + 1;
      if (this._boundsRetryCount <= 3) {
        setTimeout(() => { if (this._loadSeq === seq) this._loadMarkers(forceShowLoading); }, 350);
        return;
      }
      bounds = { swLat: 30.3, swLng: 106.4, neLat: 30.7, neLng: 106.8 };
    }
    this._boundsRetryCount = 0;

    // 检查缓存：同区域+同筛选条件不重复请求
    const zoom = this._currentScale || this.data.scale || 13;
    const filterKey = (this.data.filterStatus || '') + '|' + (this.data.filterStep || '') + '|' + (this.data.filterProjectId || this.data.filterAreaId || '') + '|' + (this.data.filterBracketEmpty ? '1' : '');
    const cacheKey = Math.round(bounds.swLat * 100) + ',' + Math.round(bounds.swLng * 100) + ',' + Math.round(bounds.neLat * 100) + ',' + Math.round(bounds.neLng * 100) + '|z' + zoom + '|' + filterKey;

    if (!forceShowLoading && !this._isFirstLoad && this._markerCache && this._markerCache[cacheKey]) {
      const cached = this._markerCache[cacheKey];
      this._deviceMarkers = cached.markers;
      this._rawDevices = cached.rawDevices;
      this.setData({
        markers: cached.markers, loading: false,
        totalCount: cached.total, displayCount: cached.markers.length, truncated: cached.truncated,
        onlineCount: cached.oc, faultCount: cached.fc, offlineCount: cached.ofc,
      });
      return;
    }

    if (!forceShowLoading && !this._isFirstLoad && !this._boundsChangedEnough(bounds)) {
      this.setData({ loading: false });
      return;
    }

    const params = {
      swLat: bounds.swLat, swLng: bounds.swLng,
      neLat: bounds.neLat, neLng: bounds.neLng,
      zoom: zoom,
    };
    if (this.data.filterBracketEmpty) {
      params.bracketEmpty = 'true';
    } else if (this.data.filterStep) {
      params.step = this.data.filterStep;
    } else if (this.data.filterStatus) {
      params.status = this.data.filterStatus;
    }
    if (this.data.filterProjectId) params.categoryId = this.data.filterProjectId;
    else if (this.data.filterAreaId) params.categoryId = this.data.filterAreaId;

    try {
      const res = await app.request({url:'/devices/markers', data:params});
      if (seq !== this._loadSeq) return;

      const result = res.data || {};
      const rawMarkers = result.markers || [];
      this._rawDevices = rawMarkers.filter(m => !m.isCluster);

      const ms = rawMarkers.map((m, i) => {
        if (m.isCluster) {
          const sz = m.count > 50 ? 48 : m.count > 20 ? 40 : 32;
          const clr = {FAULT:'#f56c6c',OFFLINE:'#909399',MAINTENANCE:'#e6a23c',ONLINE:'#67c23a'}[m.status] || '#1890ff';
          return {
            id: i, latitude: m.latitude, longitude: m.longitude,
            iconPath: '/static/marker-cluster.png', width: sz, height: sz,
            callout: { content: String(m.count), display:'ALWAYS', fontSize:12, color:'#fff', bgColor:clr, borderRadius:20, padding:4, textAlign:'center' },
            _cluster:1, _count:m.count, _deviceIds:m.deviceIds,
          };
        }
        const isStep = m.currentStep && m.currentStep >= 1 && m.currentStep <= 4 && (m.status === 'OFFLINE' || m.status === 'MAINTENANCE');
        return {
          id: i, deviceId: m.id, latitude: m.latitude, longitude: m.longitude,
          iconPath: this._icon(m.status, m.currentStep), width: isStep ? 28 : 24, height: isStep ? 40 : 32,
        };
      });

      // 拖动中不更新 markers，避免跳动
      if (this._isDragging) return;

      this._deviceMarkers = ms;
      this._lastFetchedBounds = bounds;
      this._isFirstLoad = false;

      // 更新统计
      const dc = this._rawDevices;
      const oc = dc.filter(d=>d.status==='ONLINE').length;
      const fc = dc.filter(d=>d.status==='FAULT').length;
      const ofc = dc.filter(d=>d.status==='OFFLINE').length;

      // 写入缓存
      if (!this._markerCache) this._markerCache = {};
      this._markerCache[cacheKey] = { markers: ms, rawDevices: this._rawDevices, total: result.total || rawMarkers.length, truncated: (result.total || 0) > ms.length, oc, fc, ofc };
      // 缓存最多20条
      const keys = Object.keys(this._markerCache);
      if (keys.length > 20) delete this._markerCache[keys[0]];

      this.setData({
        markers: ms, loading: false,
        totalCount: result.total || rawMarkers.length,
        displayCount: ms.length,
        truncated: (result.total || 0) > ms.length,
        onlineCount:oc, faultCount:fc, offlineCount:ofc,
      });

      // 选了项目/区域筛选后，自动居中到标记点
      if ((this.data.filterProjectId || this.data.filterAreaId) && ms.length > 0 && !this._mapCentered) {
        this._mapCentered = true;
        const pts = ms.map(m => ({ latitude: m.latitude, longitude: m.longitude }));
        const ctx = wx.createMapContext('deviceMap', this);
        ctx.includePoints({ points: pts, padding: [60, 60, 60, 60] });
      }
    } catch(e) {
      if (seq === this._loadSeq) {
        this.setData({ loading: false });
      }
      console.error('_loadMarkers error:', e);
    }
  },

  _pickPollTimer: null,
  _startPickPoll() {
    if (this._pickPollTimer) return;
    const ctx = wx.createMapContext('deviceMap', this);
    const poll = () => {
      ctx.getCenterLocation({
        success: (r) => {
          if (r.latitude && r.longitude) {
            this.setData({ pickLat: r.latitude.toFixed(6), pickLng: r.longitude.toFixed(6) });
          }
        },
      });
    };
    poll();
    this._pickPollTimer = setInterval(poll, 100);
  },
  _stopPickPoll() {
    if (this._pickPollTimer) { clearInterval(this._pickPollTimer); this._pickPollTimer = null; }
  },
  onRegionChange(e) {
    if (this.data.pickingLocation) {
      if (e.type === 'begin') this._startPickPoll();
      else if (e.type === 'end') { this._stopPickPoll(); this._startPickPoll(); }
    }

    // 记录视野 bounds
    if (e.type === 'end' && e.region && e.region.swlocation && e.region.nelocation) {
      this._visibleBounds = {
        swLat: e.region.swlocation.latitude, swLng: e.region.swlocation.longitude,
        neLat: e.region.nelocation.latitude, neLng: e.region.nelocation.longitude,
      };
    }

    if (this.data.showDevicePanel) return;

    // 拖动开始：标记正在拖动
    if (e.type === 'begin' && e.causedBy === 'gesture') {
      this._isDragging = true;
    }

    // 拖动结束：延迟更新 markers（停下来 800ms 后才刷新）
    if (e.type === 'end') {
      if (this._dragEndTimer) clearTimeout(this._dragEndTimer);
      this._dragEndTimer = setTimeout(() => {
        this._isDragging = false;
        const ctx = wx.createMapContext('deviceMap', this);
        ctx.getScale({
          success: (r2) => {
            const oldScale = this._currentScale;
            this._currentScale = r2.scale || this._currentScale || 13;
            if (oldScale !== this._currentScale) {
              this._lastFetchedBounds = null;
            }
            this._loadMarkers();
          },
        });
      }, 350);
    }
  },

  _icon(status, currentStep) {
    if (currentStep && currentStep >= 1 && currentStep <= 4 && (status === 'OFFLINE' || status === 'MAINTENANCE')) {
      const key = 'step' + currentStep;
      if (!ICON_CACHE[key]) ICON_CACHE[key] = '/static/marker-' + key + '.png';
      return ICON_CACHE[key];
    }
    const s = (status || 'ONLINE').toLowerCase();
    if (!ICON_CACHE[s]) ICON_CACHE[s] = '/static/marker-' + s + '.png';
    return ICON_CACHE[s];
  },

  _highlightMarker(idx) {
    const markers = this._deviceMarkers || this.data.markers;
    if (!markers) return;
    const prev = this._lastSelectedIdx;
    const u = {};
    if (prev >= 0 && prev < markers.length && prev !== idx) {
      u['markers['+prev+'].width'] = 24; u['markers['+prev+'].height'] = 32;
    }
    if (idx >= 0 && idx < markers.length) {
      u['markers['+idx+'].width'] = 32; u['markers['+idx+'].height'] = 42;
    }
    this._lastSelectedIdx = idx;
    if (Object.keys(u).length) this.setData(u);
  },

  _resetHighlight() {
    const prev = this._lastSelectedIdx;
    const markers = this._deviceMarkers || this.data.markers;
    if (prev >= 0 && prev < markers.length) {
      this.setData({ ['markers['+prev+'].width']:24, ['markers['+prev+'].height']:32 });
    }
    this._lastSelectedIdx = -1;
  },

  _prefixPhotoUrl(url) {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return app.globalData.API_BASE.replace('/api', '') + url;
  },

  async _openPanel(device, markerIdx) {
    if (markerIdx !== undefined) this._highlightMarker(markerIdx);
    if (device.latitude && device.longitude) {
      this.setData({ latitude:Number(device.latitude), longitude:Number(device.longitude), scale:17 });
    }
    try {
      const res = await app.request({url:'/devices/'+device.id});
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';

      let stepFields = [];
      const nbTicket = (full.tickets || []).find(t => t.type === 'NEW_BUILD');
      if (nbTicket) {
        try {
          const tRes = await app.request({url:'/tickets/'+nbTicket.id});
          const ticket = tRes.data;
          stepFields = this._buildStepFields(ticket);
        } catch(e) { console.error('load ticket step data failed:', e); }
      }

      this.setData({
        selectedDevice:full,
        deviceFields:this._buildFields(full),
        stepFields: stepFields,
        panelRefPhoto: this._prefixPhotoUrl(full.referencePhoto),
        panelPowerPhoto: this._prefixPhotoUrl(full.powerPhoto),
        showDevicePanel:true
      });
    } catch(e) {
      device.statusText = STATUS_TEXT[device.status] || device.status;
      device.statusColor = STATUS_COLOR[device.status] || '#909399';
      this.setData({
        selectedDevice:device,
        deviceFields:this._buildFields(device),
        stepFields: [],
        panelRefPhoto: this._prefixPhotoUrl(device.referencePhoto),
        panelPowerPhoto: this._prefixPhotoUrl(device.powerPhoto),
        showDevicePanel:true
      });
    }
  },

  _buildStepFields(ticket) {
    const fields = [];
    const stepNames = ['', '基础', '放线', '立杆', '安装调试'];
    const statusText = { pending: '待完成', completed: '已完成', skipped: '已跳过' };
    const powerText = { open_meter: '开表', negotiate: '协商用电', other: '其他' };
    const flangeText = { '球机法兰': '球机法兰', '双法兰': '双法兰', '三法兰': '三法兰', '90度双法兰': '90°双法兰', '180度双法兰': '180°双法兰', '270度三法兰': '270°三法兰' };

    for (let i = 1; i <= 4; i++) {
      const s = ticket['step' + i + 'Status'];
      if (!s || s === 'pending') continue;
      const prefix = '步骤' + i + '(' + stepNames[i] + ')';
      fields.push({ key: 'step' + i, label: prefix, value: statusText[s] || s, isStatus: true });

      if (i === 1) {
        if (ticket.step1Remark) fields.push({ key: 's1r', label: '备注', value: ticket.step1Remark });
        if (ticket.step1BracketLength1) fields.push({ key: 's1b1', label: '支臂1', value: ticket.step1BracketLength1 + 'm' });
        if (ticket.step1BracketLength2) fields.push({ key: 's1b2', label: '支臂2', value: ticket.step1BracketLength2 + 'm' });
        if (ticket.step1BracketLength3) fields.push({ key: 's1b3', label: '支臂3', value: ticket.step1BracketLength3 + 'm' });
        if (ticket.step1FlangeType) fields.push({ key: 's1f', label: '法兰', value: flangeText[ticket.step1FlangeType] || ticket.step1FlangeType });
        if (ticket.step1BoxDirection) fields.push({ key: 's1d', label: '箱子方向', value: ticket.step1BoxDirection });
      }
      if (i === 2) {
        if (ticket.step2CableMeters) fields.push({ key: 's2c', label: '放线', value: ticket.step2CableMeters + 'm' });
        if (ticket.step2PowerType) fields.push({ key: 's2p', label: '搭电', value: powerText[ticket.step2PowerType] || ticket.step2PowerType });
        if (ticket.step2MeterNo) fields.push({ key: 's2m', label: '表号', value: ticket.step2MeterNo });
        if (ticket.step2ContactName) fields.push({ key: 's2cn', label: '联系人', value: ticket.step2ContactName });
        if (ticket.step2Remark) fields.push({ key: 's2r', label: '备注', value: ticket.step2Remark });
      }
      if (i === 4) {
        if (ticket.step4IpAddress) fields.push({ key: 's4ip', label: 'IP', value: ticket.step4IpAddress });
      }
    }
    return fields;
  },

  _buildFields(device) {
    const fields = [];
    const keys = Object.keys(device);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (SKIP_FIELDS.has(key)) continue;
      let v = device[key];
      if (v === null || v === undefined || v === '') continue;
      if (key === 'status') v = STATUS_TEXT[v] || v;
      if (key === 'poleInstalled') v = v ? '已立杆' : '未立杆';
      if (key === 'type') v = {FAULT_REPAIR:'故障维修',REGULAR_MAINT:'定期维护',EMERGENCY:'紧急抢修',INSPECTION:'巡检',UPGRADE:'升级改造',NEW_BUILD:'新建建设',OTHER:'其他'}[v] || v;
      if (key === 'powerType') v = {open_meter:'开表',negotiate:'协商用电',other:'其他'}[v] || v;
      if (key === 'cableMeters') v = v + 'm';
      if ((key === 'contactName' || key === 'contactPhone') && device.powerType === 'open_meter') continue;
      if (key === 'currentStep') v = '第' + v + '步（' + ['','基础','放线','立杆','安装调试'][v] + '）';
      fields.push({ key, label:FIELD_LABELS[key]||key.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase()), value:String(v), isStatus:key==='status' });
    }
    return fields;
  },

  onMarkerTap(e) {
    const markerId = e.markerId;
    const markers = this.data.markers || [];
    let markerIdx = -1;
    for (let i=0;i<markers.length;i++){ if(markers[i].id===markerId){ markerIdx=i; break; } }
    if (markerIdx < 0) return;
    const marker = markers[markerIdx];
    if (marker._cluster) {
      const newScale = Math.min((this._currentScale||this.data.scale||13) + 2, 20);
      this._currentScale = newScale;
      this._lastFetchedBounds = null;
      this.setData({ latitude:marker.latitude, longitude:marker.longitude, scale:newScale });
      return;
    }
    let device = null;
    for (let i=0;i<this._rawDevices.length;i++){ if(this._rawDevices[i].id===marker.deviceId){ device=this._rawDevices[i]; break; } }
    if (!device) return;
    if (this._lastSelectedIdx === markerIdx && this.data.showDevicePanel) {
      wx.navigateTo({url:'/pages/device-detail/device-detail?id='+device.id});
      return;
    }
    this._openPanel(device, markerIdx);
  },

  onStartPick() {
    this.setData({ pickingLocation:true, pickLat:this.data.latitude.toFixed(6), pickLng:this.data.longitude.toFixed(6) });
  },
  onCancelPick() {
    this._stopPickPoll();
    this.setData({ pickingLocation:false, pickLat:'', pickLng:'' });
  },
  onConfirmPick() {
    this._stopPickPoll();
    const lat = this.data.pickLat;
    const lng = this.data.pickLng;
    this.setData({ pickingLocation:false, pickLat:'', pickLng:'' });
    wx.navigateTo({ url: '/pages/device-create/device-create?latitude=' + lat + '&longitude=' + lng });
  },

  onMapTap() {
    if (this.data.showDevicePanel) {
      this._resetHighlight();
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
    }
  },

  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const newStatus = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus: newStatus, filterBracketEmpty: false });
    this._mapCentered = false;
    this._lastFetchedBounds = null;
    if (this._filterDebounce) clearTimeout(this._filterDebounce);
    this._filterDebounce = setTimeout(() => { this._loadMarkers(true); }, 150);
  },

  onStepFilterChange(e) {
    const step = e.currentTarget.dataset.step;
    const newStep = this.data.filterStep === step ? '' : step;
    this.setData({ filterStep: newStep, filterStatus: '', filterBracketEmpty: false });
    this._mapCentered = false;
    this._lastFetchedBounds = null;
    if (this._filterDebounce) clearTimeout(this._filterDebounce);
    this._filterDebounce = setTimeout(() => { this._loadMarkers(true); }, 150);
  },

  onBracketEmptyFilter() {
    const newVal = !this.data.filterBracketEmpty;
    this.setData({ filterBracketEmpty: newVal, filterStatus: '', filterStep: '' });
    this._mapCentered = false;
    this._lastFetchedBounds = null;
    if (this._filterDebounce) clearTimeout(this._filterDebounce);
    this._filterDebounce = setTimeout(() => { this._loadMarkers(true); }, 150);
  },

  _searchTimer: null,
  onSearchInput(e) {
    const kw = (e.detail.value || '').trim();
    this.setData({ searchKeyword: kw });
    if (!kw) { this.setData({ searchResults:[], showSearchResult:false }); this._lastFetchedBounds=null; this._loadMarkers(true); return; }
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
      this._lastSelectedIdx = -1;
      app.request({url:'/devices/search', data:{keyword:kw}}).then(res => {
        const list = res.data || [];
        this._searchResults = list;
        this.setData({ searchResults:list.map((d,i)=>({...d,_idx:i})), showSearchResult:true });
      }).catch((err)=>{ console.error('onSearchInput error:', err); });
    }, 300);
  },

  onResultTap(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const device = (this._searchResults||[])[idx];
    if (!device) return;
    this.setData({ showSearchResult:false, searchKeyword:'', searchResults:[] });
    if (!device.latitude || !device.longitude) { wx.showToast({title:'该设备无坐标',icon:'none'}); return; }
    this._rawDevices = [device];
    this._lastSelectedIdx = 0;
    const m = [{ id:0, deviceId:device.id, latitude:Number(device.latitude), longitude:Number(device.longitude), iconPath:this._icon(device.status, device.currentStep), width:24, height:32 }];
    this._deviceMarkers = m;
    this.setData({ markers:m });
    this._openPanel(device, 0);
  },

  onClosePanel() { this._resetHighlight(); this.setData({showDevicePanel:false,selectedDevice:null,deviceFields:[],panelRefPhoto:'',panelPowerPhoto:''}); },
  onPanelDetail() { if(this.data.selectedDevice) wx.navigateTo({url:'/pages/device-detail/device-detail?id='+this.data.selectedDevice.id}); },
  onPanelTicket() {
    const d = this.data.selectedDevice;
    if (!d) return;
    const tickets = d.tickets || [];
    const active = tickets.find(t => ['PENDING','ASSIGNED','IN_PROGRESS','PENDING_REVIEW','REOPENED'].includes(t.status));
    if (active) {
      wx.navigateTo({url:'/pages/ticket-detail/ticket-detail?id='+active.id});
    } else {
      wx.navigateTo({url:'/pages/ticket-create/ticket-create?deviceId='+d.id+'&deviceName='+d.name});
    }
  },
  onNavigate() { const d=this.data.selectedDevice; if(d&&d.latitude) wx.openLocation({latitude:Number(d.latitude),longitude:Number(d.longitude),name:d.name,scale:18}); },

  async _loadColleagues() {
    try {
      const res = await app.request({ url: '/users/locations' });
      const list = res.data || [];
      var circles = [];
      for (var i = 0; i < list.length; i++) {
        var u = list[i];
        circles.push({
          latitude: u.lastLat, longitude: u.lastLng,
          color: '#1890ff33', fillColor: '#1890ff22', radius: 50, strokeWidth: 2,
        });
      }
      this.setData({ colleagueCircles: circles, colleagueCount: list.length, showColleagues: true });
    } catch(e) { console.error('_loadColleagues error:', e); }
  },

  onToggleColleagues() {
    var show = !this.data.showColleagues;
    if (show) {
      this.setData({ showColleagues: true });
      this._loadColleagues();
    } else {
      this.setData({ showColleagues: false, colleagueCircles: [], colleagueCount: 0 });
    }
  },

  onRefresh() { this._mapCentered=false; this._lastFetchedBounds=null; this._loadMarkers(true); this._loadColleagues(); },

  previewPanelPhoto(e) {
    const url = e.currentTarget.dataset.url;
    if (url) wx.previewImage({ current: url, urls: [url] });
  },
});


