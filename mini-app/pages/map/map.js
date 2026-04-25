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

const MIN_ZOOM_INDIVIDUAL = 12;
const MAX_MARKERS = 500;
const ICON_CACHE = {};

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
    totalCount:0, displayCount:0, truncated:false,
    statusBarHeight: 44,
    colleagueCircles: [],
    colleagueCount: 0,
    showColleagues: true,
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
    // 恢复上次筛选状态
    const saved = wx.getStorageSync('map_filter') || {};
    this.setData({
      markers:[], showDevicePanel:false, selectedDevice:null, deviceFields:[],
      panelRefPhoto:'', panelPowerPhoto:'',
      filterStatus:'', searchKeyword:'', searchResults:[], showSearchResult:false,
      areaIndex: saved.areaIndex || 0, projectIndex: saved.projectIndex || 0,
      filterAreaId: saved.filterAreaId || '', filterProjectId: saved.filterProjectId || '',
      totalCount:0, displayCount:0, truncated:false,
    });
    this._init();
    setTimeout(() => this._initCanvas(), 500);
    // Start colleague location tracking
    this._uploadMyLocation();
    this._locationTimer = setInterval(() => this._uploadMyLocation(), 60000);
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

  _initCanvas() {
    const query = wx.createSelectorQuery().in(this);
    query.select('#dotCanvas').fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0] || !res[0].node) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio || 2;
      canvas.width = res[0].width * dpr;
      canvas.height = res[0].height * dpr;
      ctx.scale(dpr, dpr);
      this._canvas = canvas;
      this._ctx = ctx;
      this._canvasW = res[0].width;
      this._canvasH = res[0].height;
      this._canvasReady = true;
      // 首次绘制
      this._drawDotsOnCanvas();
    });
  },

  _drawDotsOnCanvas() {
    const ctx = this._ctx;
    const canvas = this._canvas;
    if (!ctx || !canvas) return;
    const devices = this._visibleDevices || this._rawDevices || [];
    const bounds = this._visibleBounds;
    if (!bounds || devices.length === 0) return;

    const W = this._canvasW, H = this._canvasH;
    const dpr = wx.getSystemInfoSync().pixelRatio || 2;
    ctx.clearRect(0, 0, W, H);

    const latRange = bounds.neLat - bounds.swLat;
    const lngRange = bounds.neLng - bounds.swLng;
    if (latRange <= 0 || lngRange <= 0) return;

    const dotR = devices.length > 500 ? 3 : devices.length > 200 ? 4 : 5;

    for (let i = 0; i < devices.length; i++) {
      const d = devices[i];
      const lat = Number(d.latitude), lng = Number(d.longitude);
      if (!lat || !lng) continue;
      const x = ((lng - bounds.swLng) / lngRange) * W;
      const y = ((bounds.neLat - lat) / latRange) * H;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;

      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = this._dotColor(d.status, d.currentStep);
      ctx.fill();
    }
  },

  _dotColor(status, currentStep) {
    if (status === 'OFFLINE' && currentStep) {
      return { 1:'#3498db', 2:'#9b59b6', 3:'#1abc9c', 4:'#f39c12' }[currentStep] || '#909399';
    }
    return { ONLINE:'#67c23a', OFFLINE:'#909399', FAULT:'#f56c6c', MAINTENANCE:'#e6a23c', DECOMMISSIONED:'#909399' }[status] || '#909399';
  },

  onCanvasTap(e) {
    // Canvas 不处理点击，由原生 marker 处理
  },

  async _init() {
    await this._loadCategories();
    this._loadStats();
    this._loadMarkers();
  },

  async _loadStats() {
    try {
      const res = await app.request({url:'/devices/stats'});
      const d = res.data || {};
      this.setData({ onlineCount:d.online||0, faultCount:d.fault||0, offlineCount:d.offline||0, totalCount:d.total||0 });
    } catch(e){}
  },

  async _loadCategories() {
    try {
      const res = await app.request({url:'/device-categories/regions'});
      const regions = res.data || [];
      this._allCategories = regions;
      const areaList = [{id:'',name:'全部区域'}].concat(regions.map(r=>({id:r.id,name:r.name})));
      // 恢复上次的项目列表
      let projectList = [{id:'',name:'全部项目'}];
      const savedAreaId = this.data.filterAreaId;
      if (savedAreaId) {
        const area = regions.find(r=>r.id===savedAreaId);
        if (area && area.children) projectList = projectList.concat(area.children.map(c=>({id:c.id,name:c.name})));
      } else {
        regions.forEach(r=>{ if(r.children) projectList=projectList.concat(r.children.map(c=>({id:c.id,name:c.name}))); });
      }
      this.setData({ areaList, projectList });
    } catch(e){}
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
    this._loadMarkers();
  },

  onProjectChange(e) {
    const idx = Number(e.detail.value);
    this.setData({ projectIndex:idx, filterProjectId:this.data.projectList[idx].id });
    wx.setStorageSync('map_filter', { areaIndex:this.data.areaIndex, projectIndex:idx, filterAreaId:this.data.filterAreaId, filterProjectId:this.data.projectList[idx].id });
    this._loadMarkers();
  },

  async _loadMarkers() {
    this.setData({ loading:true });
    // Only close panel if this is a filter change (not initial load while panel is closed)
    if (this.data.showDevicePanel) {
      this._resetHighlight();
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
    }
    this._lastSelectedIdx = -1;
    // 清空旧 markers 减少渲染压力
    if (this.data.markers.length > 100) {
      this.setData({ markers: [] });
    }
    const params = { lightweight:'1' };
    if (this.data.filterStatus) params.status = this.data.filterStatus;
    if (this.data.filterProjectId) params.categoryId = this.data.filterProjectId;
    else if (this.data.filterAreaId) params.categoryId = this.data.filterAreaId;

    try {
      const res = await app.request({url:'/devices/map', data:params});
      this._rawDevices = res.data || [];
      // 初始加载时也获取可视区域
      if (!this._visibleBounds) {
        const ctx2 = wx.createMapContext('deviceMap', this);
        ctx2.getRegion({
          success: (r) => {
            if (r.swlocation && r.nelocation) {
              this._visibleBounds = {
                swLat: r.swlocation.latitude, swLng: r.swlocation.longitude,
                neLat: r.nelocation.latitude, neLng: r.nelocation.longitude,
              };
            }
          },
          fail: () => {},
        });
      }
      const ms = this._buildMarkers(this._rawDevices);
      this._deviceMarkers = ms;
      this.setData({ markers:ms, loading:false, totalCount:this._rawDevices.length, displayCount:ms.length, truncated:ms.length < this._rawDevices.length });
      // 触发视口刷新以更新裁剪区域
      if (!this._visibleBounds) {
        setTimeout(() => {
          const ctx3 = wx.createMapContext('deviceMap', this);
          ctx3.getRegion({
            success: (r) => {
              if (r.swlocation && r.nelocation) {
                this._visibleBounds = {
                  swLat: r.swlocation.latitude, swLng: r.swlocation.longitude,
                  neLat: r.nelocation.latitude, neLng: r.nelocation.longitude,
                };
                // 用新视口重新裁剪
                const ms2 = this._buildMarkers(this._rawDevices);
                if (ms2.length !== ms.length) {
                  this._deviceMarkers = ms2;
                  this.setData({ markers: ms2, displayCount: ms2.length });
                }
              }
            },
          });
        }, 500);
      }
      if (ms.length > 0 && !this._mapCentered) {
        let sLat=0, sLng=0;
        for (let i=0;i<ms.length;i++){ sLat+=ms[i].latitude; sLng+=ms[i].longitude; }
        this.setData({ latitude:sLat/ms.length, longitude:sLng/ms.length });
        this._mapCentered = true;
      }
    } catch(e) { this.setData({loading:false}); }
  },

  _tapMarkers(devices) {
    const ms = [];
    for (let i = 0; i < devices.length; i++) {
      const d = devices[i];
      const lat = Number(d.latitude), lng = Number(d.longitude);
      if (!lat || !lng) continue;
      ms.push({
        id: i, deviceId: d.id, latitude: lat, longitude: lng,
        width: 1, height: 1,  // 最小尺寸，不可见
        alpha: 0,  // 完全透明
        iconPath: '/static/marker-online.png',  // 必须有但不会显示
        callout: { display: 'BYCLICK', padding: 0, borderRadius: 0, bgColor: 'transparent', fontSize: 0 },
      });
    }
    return ms;
  },

  _buildMarkers(devices) {
    const zoom = this._currentScale || this.data.scale || 13;
    let bounds = this._visibleBounds;
    let visible = devices;
    if (bounds) {
      const latPad = (bounds.neLat - bounds.swLat) * 0.2;
      const lngPad = (bounds.neLng - bounds.swLng) * 0.2;
      const swLat = bounds.swLat - latPad, neLat = bounds.neLat + latPad;
      const swLng = bounds.swLng - lngPad, neLng = bounds.neLng + lngPad;
      visible = devices.filter(d => {
        const lat = Number(d.latitude), lng = Number(d.longitude);
        return lat >= swLat && lat <= neLat && lng >= swLng && lng <= neLng;
      });
    }
    this._visibleDevices = visible;

    // Canvas 模式：Canvas 画点 + 原生 marker 用于点击
    if (this._canvasReady && visible.length > 60) {
      this._drawDotsOnCanvas();
      // 返回透明 marker 仅用于点击检测（不可见但可点击）
      return this._tapMarkers(visible);
    }
    // 少量点位用原生 markers
    if (zoom >= MIN_ZOOM_INDIVIDUAL || visible.length <= 60) {
      return this._individualMarkers(visible);
    }
    return this._clusterMarkers(visible, zoom);
  },

  _individualMarkers(devices) {
    const ms = [];
    const max = Math.min(devices.length, MAX_MARKERS);
    for (let i = 0; i < max; i++) {
      const d = devices[i];
      const lat = Number(d.latitude), lng = Number(d.longitude);
      if (isNaN(lat) || isNaN(lng)) continue;
      ms.push({
        id: i, deviceId: d.id, latitude: lat, longitude: lng,
        iconPath: this._icon(d.status, d.currentStep), width: 24, height: 32,
        callout: { display: 'BYCLICK', padding: 0, borderRadius: 0, borderWidth: 0, borderColor: 'transparent', bgColor: 'transparent', fontSize: 0 },
      });
    }
    return ms;
  },

  _icon(status, currentStep) {
    // NEW_BUILD 设备按步骤显示不同图标
    if (status === 'OFFLINE' && currentStep && currentStep >= 1 && currentStep <= 4) {
      const key = 'step' + currentStep;
      if (!ICON_CACHE[key]) ICON_CACHE[key] = '/static/marker-' + key + '.png';
      return ICON_CACHE[key];
    }
    const s = (status || 'ONLINE').toLowerCase();
    if (!ICON_CACHE[s]) ICON_CACHE[s] = '/static/marker-' + s + '.png';
    return ICON_CACHE[s];
  },

  _clusterIcon(status) {
    const s = (status || 'ONLINE').toLowerCase();
    const key = 'c_' + s;
    if (!ICON_CACHE[key]) ICON_CACHE[key] = '/static/marker-cluster-' + s + '.png';
    return ICON_CACHE[key];
  },

  _clusterMarkers(devices, zoom) {
    let gridSize;
    if (zoom <= 8) gridSize = 0.05;
    else if (zoom <= 10) gridSize = 0.02;
    else if (zoom <= 11) gridSize = 0.01;
    else gridSize = 0.005;

    const buckets = {};
    for (let i = 0; i < devices.length; i++) {
      const d = devices[i];
      const lat = Number(d.latitude), lng = Number(d.longitude);
      if (isNaN(lat) || isNaN(lng)) continue;
      const key = (lat / gridSize | 0) + ',' + (lng / gridSize | 0);
      if (!buckets[key]) buckets[key] = { lat:0, lng:0, count:0, fault:0, offline:0, maint:0, first:null };
      const b = buckets[key];
      b.lat += lat; b.lng += lng; b.count++;
      if (d.status === 'FAULT') b.fault++;
      else if (d.status === 'OFFLINE') b.offline++;
      else if (d.status === 'MAINTENANCE') b.maint++;
      if (!b.first) b.first = d;
    }

    const ms = [];
    let id = 0;
    const keys = Object.keys(buckets);
    for (let k = 0; k < keys.length; k++) {
      const b = buckets[keys[k]];
      const avgLat = b.lat / b.count;
      const avgLng = b.lng / b.count;

      if (b.count === 1) {
        ms.push({ id:id++, deviceId:b.first.id, latitude:avgLat, longitude:avgLng, iconPath:this._icon(b.first.status, b.first.currentStep), width:24, height:32 });
      } else {
        let dom = 'ONLINE';
        if (b.fault > 0) dom = 'FAULT';
        else if (b.offline > 0) dom = 'OFFLINE';
        else if (b.maint > 0) dom = 'MAINTENANCE';
        const sz = b.count > 100 ? 56 : b.count > 20 ? 48 : 40;
        ms.push({
          id:id++, latitude:avgLat, longitude:avgLng,
          iconPath: this._clusterIcon(dom), width:sz, height:sz,
          callout: { content:String(b.count), display:'ALWAYS', fontSize:12, color:'#fff', bgColor:STATUS_COLOR[dom]||'#1890ff', borderRadius:20, padding:4, textAlign:'center' },
          _cluster:1, _count:b.count,
        });
      }
    }
    return ms;
  },

  onRegionChange(e) {
    if (e.type !== 'end') return;
    if (this._zoomTimer) clearTimeout(this._zoomTimer);
    this._zoomTimer = setTimeout(() => {
      var ctx = wx.createMapContext('deviceMap', this);
      // 同时获取 region + scale，合并为一次处理
      ctx.getRegion({
        success: (r) => {
          if (r.swlocation && r.nelocation) {
            this._visibleBounds = {
              swLat: r.swlocation.latitude, swLng: r.swlocation.longitude,
              neLat: r.nelocation.latitude, neLng: r.nelocation.longitude,
            };
          }
          ctx.getScale({
            success: (r2) => {
              var ns = r2.scale || this._currentScale || 13;
              var oldScale = this._currentScale || 13;
              this._currentScale = ns;
              // Canvas 重绘
              if (this._canvasReady && this._rawDevices.length > 60) {
                this._drawDotsOnCanvas();
              }
              // 聚合模式切换时重建 markers
              var wasClustered = oldScale < MIN_ZOOM_INDIVIDUAL;
              var nowClustered = ns < MIN_ZOOM_INDIVIDUAL;
              if (wasClustered !== nowClustered && this._rawDevices && this._rawDevices.length > 0) {
                var ms = this._buildMarkers(this._rawDevices);
                this._deviceMarkers = ms;
                this.setData({ markers: ms });
              }
            },
          });
        },
      });
    }, 600);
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
    // Only move map if panel was not already open (prevents jump when switching devices)
    const wasOpen = this.data.showDevicePanel;
    if (!wasOpen) {
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
    }
    if (device.latitude && device.longitude) {
      this.setData({ latitude:Number(device.latitude), longitude:Number(device.longitude), scale:17 });
    }
    try {
      const res = await app.request({url:'/devices/'+device.id});
      const full = res.data;
      full.statusText = STATUS_TEXT[full.status] || full.status;
      full.statusColor = STATUS_COLOR[full.status] || '#909399';
      this.setData({
        selectedDevice:full,
        deviceFields:this._buildFields(full),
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
        panelRefPhoto: this._prefixPhotoUrl(device.referencePhoto),
        panelPowerPhoto: this._prefixPhotoUrl(device.powerPhoto),
        showDevicePanel:true
      });
    }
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
      // 开表时不显示联系人和联系方式
      if ((key === 'contactName' || key === 'contactPhone') && device.powerType === 'open_meter') continue;
      // NEW_BUILD 设备显示当前步骤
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
      // 居中到聚合点 + 放大2级
      const newScale = Math.min((this._currentScale||this.data.scale||13) + 2, 20);
      this._currentScale = newScale;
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

  onMapTap() {
    if (this.data.showDevicePanel) {
      this._resetHighlight();
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
    }
  },

  onFilterChange(e) {
    const status = e.currentTarget.dataset.status;
    const newStatus = this.data.filterStatus === status ? '' : status;
    this.setData({ filterStatus: newStatus });
    this._mapCentered = false;
    // 防抖：取消上一次未完成的请求
    if (this._filterDebounce) clearTimeout(this._filterDebounce);
    this._filterDebounce = setTimeout(() => { this._loadMarkers(); }, 150);
  },

  _searchTimer: null,
  onSearchInput(e) {
    const kw = (e.detail.value || '').trim();
    this.setData({ searchKeyword: kw });
    if (!kw) { this.setData({ searchResults:[], showSearchResult:false }); this._loadMarkers(); return; }
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this.setData({ showDevicePanel:false, selectedDevice:null, deviceFields:[], panelRefPhoto:'', panelPowerPhoto:'' });
      this._lastSelectedIdx = -1;
      app.request({url:'/devices/search', data:{keyword:kw}}).then(res => {
        const list = res.data || [];
        this._searchResults = list;
        this.setData({ searchResults:list.map((d,i)=>({...d,_idx:i})), showSearchResult:true });
      }).catch(()=>{});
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
    // Check for active ticket (PENDING/ASSIGNED/IN_PROGRESS/PENDING_REVIEW/REOPENED)
    const tickets = d.tickets || [];
    const active = tickets.find(t => ['PENDING','ASSIGNED','IN_PROGRESS','PENDING_REVIEW','REOPENED'].includes(t.status));
    if (active) {
      wx.navigateTo({url:'/pages/ticket-detail/ticket-detail?id='+active.id});
    } else {
      wx.navigateTo({url:'/pages/ticket-create/ticket-create?deviceId='+d.id+'&deviceName='+d.name});
    }
  },
  onNavigate() { const d=this.data.selectedDevice; if(d&&d.latitude) wx.openLocation({latitude:Number(d.latitude),longitude:Number(d.longitude),name:d.name,scale:18}); },

  onLocate() {
    wx.getLocation({ type:'gcj02',
      success: r => { this.setData({latitude:r.latitude,longitude:r.longitude,scale:15}); },
      fail: () => { wx.showToast({title:'无法获取位置',icon:'none'}); },
    });
  },

  _uploadMyLocation() {
    try {
      wx.getLocation({
        type: 'gcj02',
        success: (r) => {
          app.request({ url: '/users/location', method: 'POST', data: { latitude: r.latitude, longitude: r.longitude } }).catch(()=>{});
        },
        fail: () => {},
      });
    } catch(e) {
      // 静默忽略定位失败
    }
  },

  async _loadColleagues() {
    try {
      const res = await app.request({ url: '/users/locations' });
      const list = res.data || [];
      var circles = [];
      for (var i = 0; i < list.length; i++) {
        var u = list[i];
        circles.push({
          latitude: u.lastLat,
          longitude: u.lastLng,
          color: '#1890ff33',
          fillColor: '#1890ff22',
          radius: 50,
          strokeWidth: 2,
        });
      }
      this.setData({ colleagueCircles: circles, colleagueCount: list.length, showColleagues: true });
    } catch(e) {}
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

  _mergeMarkers() {
    // 同事位置已通过 circles 显示，无需合并到 markers
  },

  onRefresh() { this._mapCentered=false; this._loadMarkers(); this._loadColleagues(); },

  previewPanelPhoto(e) {
    const url = e.currentTarget.dataset.url;
    if (url) wx.previewImage({ current: url, urls: [url] });
  },
});
