<template>
  <div class="map-page">
    <div class="map-toolbar">
      <div class="toolbar-left">
        <el-input v-model="searchKeyword" placeholder="搜索设备编号/名称..." clearable size="small" style="width: 220px" @input="onSearch" @clear="onClearSearch">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="toolbar-center">
        <el-select v-model="filterRegion" placeholder="全部区域" clearable size="small" style="width: 120px" @change="onRegionChange">
          <el-option v-for="r in regions" :key="r.id" :label="r.name" :value="r.id" />
        </el-select>
        <el-select v-model="filterProject" placeholder="全部项目" clearable size="small" style="width: 140px" @change="loadMarkers">
          <el-option v-for="p in filteredProjects" :key="p.id" :label="p.name" :value="p.id" />
        </el-select>
        <div class="status-filters">
          <span class="sf-item {{filterStatus===''?'sf-active':''}}" @click="filterStatus='';loadMarkers()">全部</span>
          <span class="sf-item {{filterStatus==='ONLINE'?'sf-active':''}}" @click="filterStatus='ONLINE';loadMarkers()">在线</span>
          <span class="sf-item {{filterStatus==='OFFLINE'?'sf-active':''}}" @click="filterStatus='OFFLINE';loadMarkers()">离线</span>
          <span class="sf-item {{filterStatus==='FAULT'?'sf-active':''}}" @click="filterStatus='FAULT';loadMarkers()">故障</span>
        </div>
      </div>
      <div class="toolbar-right">
        <span class="stat-item"><span class="dot-online"></span>{{ onlineCount }}</span>
        <span class="stat-item"><span class="dot-fault"></span>{{ faultCount }}</span>
        <span class="stat-item"><span class="dot-offline"></span>{{ offlineCount }}</span>
        <el-button size="small" circle @click="refreshMap"><el-icon><Refresh /></el-icon></el-button>
      </div>
    </div>
    <div v-if="searchResults.length > 0 && searchKeyword" class="search-dropdown">
      <div class="search-item" v-for="item in searchResults" :key="item.id" @click="onSelectDevice(item)">
        <span class="search-dot" :style="{ background: statusColor(item.status) }"></span>
        <div class="search-info">
          <div class="search-name"><b>{{ item.code }}</b> {{ item.name }}</div>
          <div class="search-loc">{{ item.location || '' }}</div>
        </div>
      </div>
    </div>
    <div ref="mapEl" class="map-container"></div>
    <div v-if="loading" class="map-loading"><div class="spinner"></div><span>加载中...</span></div>
    <transition name="slide-right">
      <div v-if="selectedDevice" class="device-panel">
        <div class="panel-header">
          <div class="panel-dot" :style="{ background: statusColor(selectedDevice.status) }"></div>
          <div class="panel-title-wrap">
            <div class="panel-name">{{ selectedDevice.name }}</div>
            <div class="panel-code">{{ selectedDevice.code }}</div>
          </div>
          <el-tag :type="statusTag(selectedDevice.status)" size="small" effect="dark">{{ statusText(selectedDevice.status) }}</el-tag>
          <el-button text @click="closePanel" style="margin-left:6px">✕</el-button>
        </div>
        <div class="panel-body">
          <div class="panel-field" v-for="f in deviceFields" :key="f.key">
            <span class="field-label">{{ f.label }}</span>
            <span class="field-value">{{ f.value }}</span>
          </div>
        </div>
        <div class="panel-actions">
          <el-button type="primary" size="small" @click="$router.push('/devices/list')">📋 设备详情</el-button>
          <el-button type="success" size="small" @click="$router.push('/tickets/create')">📝 创建工单</el-button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue';
import { deviceApi, categoryApi } from '@/api';
import { useRouter } from 'vue-router';
import L from 'leaflet';

const router = useRouter();
const mapEl = ref<HTMLElement>();
const loading = ref(false);
const searchKeyword = ref('');
const filterStatus = ref('');
const filterRegion = ref('');
const filterProject = ref('');
const devices = ref<any[]>([]);
const searchResults = ref<any[]>([]);
const selectedDevice = ref<any>(null);
const deviceFields = ref<any[]>([]);
const regions = ref<any[]>([]);
const allCategories = ref<any[]>([]);
let map: L.Map | null = null;
let markersLayer: L.LayerGroup | null = null;
let hlMarker: L.Marker | null = null;

const onlineCount = computed(() => devices.value.filter(d => d.status === 'ONLINE').length);
const faultCount = computed(() => devices.value.filter(d => d.status === 'FAULT').length);
const offlineCount = computed(() => devices.value.filter(d => ['OFFLINE','MAINTENANCE'].includes(d.status)).length);
const filteredProjects = computed(() => {
  if (!filterRegion.value) return allCategories.value.filter(c => c.level === 2);
  return allCategories.value.filter(c => c.level === 2 && c.parentId === filterRegion.value);
});

const statusColor = (s: string) => ({ ONLINE:'#67c23a', OFFLINE:'#909399', FAULT:'#f56c6c', MAINTENANCE:'#e6a23c' }[s] || '#409eff');
const statusText = (s: string) => ({ ONLINE:'在线', OFFLINE:'离线', FAULT:'故障', MAINTENANCE:'维护中' }[s] || s);
const statusTag = (s: string) => ({ ONLINE:'success', OFFLINE:'info', FAULT:'danger', MAINTENANCE:'warning' }[s] || '') as any;

function outOfChina(lng: number, lat: number) { return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271; }
function wgs84ToGcj02(lng: number, lat: number): [number, number] {
  if (outOfChina(lng, lat)) return [lat, lng];
  const a = 6378245.0, ee = 0.00669342162296594323;
  let dLat = -100+2*lng+3*lat+0.2*lat*lat+0.1*lng*lat+0.2*Math.sqrt(Math.abs(lng));
  dLat += (20*Math.sin(6*lng*Math.PI)+20*Math.sin(2*lng*Math.PI))*2/3;
  dLat += (20*Math.sin(lat*Math.PI)+40*Math.sin(lat/3*Math.PI))*2/3;
  dLat += (160*Math.sin(lat/12*Math.PI)+320*Math.sin(lat*Math.PI/30))*2/3;
  let dLng = 300+lng+2*lat+0.1*lng*lng+0.1*lng*lat+0.1*Math.sqrt(Math.abs(lng));
  dLng += (20*Math.sin(6*lng*Math.PI)+20*Math.sin(2*lng*Math.PI))*2/3;
  dLng += (20*Math.sin(lng*Math.PI)+40*Math.sin(lng/3*Math.PI))*2/3;
  dLng += (150*Math.sin(lng/12*Math.PI)+300*Math.sin(lng/30*Math.PI))*2/3;
  const radLat = lat/180*Math.PI, magic = 1-ee*Math.sin(radLat)**2, sq = Math.sqrt(magic);
  dLat = dLat*180/((a*(1-ee))/(magic*sq)*Math.PI);
  dLng = dLng*180/((a/sq)*Math.cos(radLat)*Math.PI);
  return [lat+dLat, lng+dLng];
}

function mkIcon(status: string, sz = 12) {
  const c = statusColor(status);
  const sh = status==='ONLINE'?'0 0 6px rgba(103,194,58,0.5)':status==='FAULT'?'0 0 6px rgba(245,108,108,0.5)':'0 1px 3px rgba(0,0,0,0.3)';
  return L.divIcon({ className:'mkr', html:`<div style="width:${sz}px;height:${sz}px;border-radius:50%;background:${c};border:2px solid #fff;box-shadow:${sh}"></div>`, iconSize:[sz+4,sz+4], iconAnchor:[(sz+4)/2,(sz+4)/2] });
}

const FM: Record<string,string> = { type:'类型', location:'位置', ipAddress:'IP地址', manufacturer:'品牌', model:'型号', cableMeters:'放线(米)', powerType:'搭电方式', meterNo:'电表号', contactName:'联系人', contactPhone:'联系电话', poleInstalled:'立杆', remark:'备注' };
function buildFields(d: any) {
  const r: any[] = [];
  for (const [k,l] of Object.entries(FM)) {
    let v = d[k]; if (v==null||v==='') continue;
    if (k==='poleInstalled') v = v?'已立杆':'未立杆';
    else if (k==='cableMeters') v = v+'m';
    else if (k==='powerType') v = {open_meter:'开表',negotiate:'协商',other:'其他'}[v]||v;
    r.push({key:k, label:l, value:String(v)});
  }
  return r;
}

async function loadCategories() {
  try { const [r,l] = await Promise.all([categoryApi.regions(), categoryApi.list()]); regions.value = r.data||[]; allCategories.value = l.data||[]; } catch(e) { console.error(e); }
}

async function loadMarkers() {
  if (!map||!markersLayer) return;
  loading.value = true;
  markersLayer.clearLayers();
  if (hlMarker) { map.removeLayer(hlMarker); hlMarker = null; }
  const catId = filterProject.value||filterRegion.value||undefined;
  try {
    const res = await deviceApi.mapDevices(undefined, filterStatus.value||undefined, catId);
    devices.value = res.data;
    const valid = res.data.filter((d:any) => d.latitude && d.longitude);
    valid.forEach((d:any) => {
      const [la,lo] = wgs84ToGcj02(d.longitude, d.latitude);
      const m = L.marker([la,lo], { icon: mkIcon(d.status) });
      m.on('click', () => onSelectDevice(d));
      markersLayer!.addLayer(m);
    });
    if (valid.length > 0) {
      const b = L.latLngBounds(valid.map((d:any) => { const [la,lo] = wgs84ToGcj02(d.longitude,d.latitude); return [la,lo]; }));
      if (b.isValid()) map.fitBounds(b, {padding:[50,50], maxZoom:16});
    }
  } catch(e) { console.error(e); }
  finally { loading.value = false; }
}

function onRegionChange() { filterProject.value = ''; loadMarkers(); }

async function onSelectDevice(d: any) {
  searchResults.value = []; searchKeyword.value = '';
  try { const r = await deviceApi.detail(d.id); selectedDevice.value = r.data; deviceFields.value = buildFields(r.data); showOnMap(r.data); }
  catch { selectedDevice.value = d; deviceFields.value = buildFields(d); showOnMap(d); }
}

function showOnMap(d: any) {
  if (!map||!d.latitude||!d.longitude) return;
  if (hlMarker) map.removeLayer(hlMarker);
  const [la,lo] = wgs84ToGcj02(d.longitude, d.latitude);
  hlMarker = L.marker([la,lo], { icon: mkIcon(d.status||'ONLINE', 18) }).addTo(map);
  map.flyTo([la,lo], 17, {duration:0.5});
}

function closePanel() { selectedDevice.value = null; deviceFields.value = []; if (hlMarker&&map) { map.removeLayer(hlMarker); hlMarker = null; } }

async function onSearch() {
  if (!searchKeyword.value||searchKeyword.value.length<1) { searchResults.value = []; return; }
  try { const r = await deviceApi.search(searchKeyword.value); searchResults.value = r.data||[]; } catch { searchResults.value = []; }
}
function onClearSearch() { searchResults.value = []; }
function refreshMap() { closePanel(); filterStatus.value=''; filterRegion.value=''; filterProject.value=''; loadMarkers(); }

onMounted(async () => {
  await nextTick();
  // Fix Leaflet icon paths for Vite
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
  map = L.map(mapEl.value!, { center: [30.46, 106.63], zoom: 13, zoomControl: false, attributionControl: false });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('/api/tiles/{z}/{x}/{y}', { maxZoom: 19, minZoom: 5, tileSize: 256 }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
  await loadCategories();
  loadMarkers();
});

onUnmounted(() => { map?.remove(); map = null; });
</script>

<style scoped>
.map-page { position: relative; height: calc(100vh - 100px); border-radius: 16px; overflow: hidden; background: #e8ecef; }
.map-container { width: 100%; height: 100%; }
.map-toolbar { position: absolute; top: 12px; left: 12px; right: 12px; z-index: 1000; display: flex; align-items: center; gap: 10px; background: rgba(255,255,255,0.95); backdrop-filter: blur(12px); border-radius: 12px; padding: 10px 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
.toolbar-left { flex-shrink: 0; }
.toolbar-center { flex: 1; display: flex; align-items: center; gap: 8px; justify-content: center; }
.toolbar-right { flex-shrink: 0; display: flex; align-items: center; gap: 10px; }
.stat-item { display: flex; align-items: center; gap: 4px; font-size: 13px; color: #595959; }
.dot-online, .dot-fault, .dot-offline { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
.dot-online { background: #67c23a; box-shadow: 0 0 4px rgba(103,194,58,0.5); }
.dot-fault { background: #f56c6c; box-shadow: 0 0 4px rgba(245,108,108,0.5); }
.dot-offline { background: #909399; }
.search-dropdown { position: absolute; top: 60px; left: 12px; z-index: 1001; background: #fff; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.15); max-height: 360px; overflow-y: auto; width: 340px; }
.search-item { display: flex; align-items: center; gap: 10px; padding: 12px 16px; cursor: pointer; border-bottom: 1px solid #f5f5f5; }
.search-item:hover { background: #f5f7fa; }
.search-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.search-info { flex: 1; min-width: 0; }
.search-name { font-size: 14px; color: #1a1a2e; }
.search-loc { font-size: 12px; color: #909399; margin-top: 2px; }
.map-loading { position: absolute; top: 80px; left: 50%; transform: translateX(-50%); z-index: 1000; display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.95); backdrop-filter: blur(8px); padding: 10px 20px; border-radius: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); font-size: 13px; color: #595959; }
.spinner { width: 16px; height: 16px; border: 2px solid #e8e8e8; border-top-color: #1890ff; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.device-panel { position: absolute; top: 70px; right: 12px; z-index: 1000; width: 340px; max-height: calc(100vh - 160px); overflow-y: auto; background: rgba(255,255,255,0.95); backdrop-filter: blur(12px); border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.12); }
.panel-header { display: flex; align-items: center; gap: 10px; padding: 16px; border-bottom: 1px solid #f0f0f0; }
.panel-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }
.panel-title-wrap { flex: 1; min-width: 0; }
.panel-name { font-size: 16px; font-weight: 600; color: #1a1a2e; }
.panel-code { font-size: 12px; color: #909399; margin-top: 2px; font-family: monospace; }
.panel-body { padding: 8px 16px; }
.panel-field { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f8f8f8; }
.panel-field:last-child { border-bottom: none; }
.field-label { font-size: 13px; color: #909399; }
.field-value { font-size: 13px; color: #303133; text-align: right; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.panel-actions { display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid #f0f0f0; }
.panel-actions .el-button { flex: 1; }
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.3s cubic-bezier(0.4,0,0.2,1); }
.slide-right-enter-from, .slide-right-leave-to { transform: translateX(100%); opacity: 0; }
:deep(.mkr) { background: none !important; border: none !important; }
:deep(.leaflet-marker-pane) { z-index: 600 !important; }
:deep(.leaflet-pane) { z-index: auto; }
.status-filters { display: flex; gap: 4px; }
.sf-item { padding: 4px 12px; border-radius: 6px; font-size: 12px; cursor: pointer; color: #595959; background: #f5f5f5; transition: all 0.2s; }
.sf-item.sf-active { background: #1890ff; color: #fff; }
</style>
