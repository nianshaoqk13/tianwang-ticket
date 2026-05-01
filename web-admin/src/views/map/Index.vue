<template>
  <div class="map-page">
    <!-- 顶部工具栏 -->
    <div class="map-toolbar">
      <div class="toolbar-section toolbar-search">
        <el-input v-model="searchKeyword" placeholder="搜索设备编号/名称/位置..." clearable size="default" style="width: 260px" @input="onSearch" @clear="onClearSearch">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="toolbar-section toolbar-filters">
        <el-select v-model="filterRegion" placeholder="全部区域" clearable size="default" style="width: 120px" @change="onRegionChange">
          <el-option v-for="r in regions" :key="r.id" :label="r.name" :value="r.id" />
        </el-select>
        <el-select v-model="filterProject" placeholder="全部项目" clearable size="default" style="width: 140px" @change="loadMarkers">
          <el-option v-for="p in filteredProjects" :key="p.id" :label="p.name" :value="p.id" />
        </el-select>
        <div class="status-pills">
          <span :class="['pill', filterStatus===''?'pill-active':'']" @click="filterStatus='';loadMarkers()">全部</span>
          <span :class="['pill', filterStatus==='ONLINE'?'pill-online':'']" @click="filterStatus='ONLINE';loadMarkers()">🟢 在线</span>
          <span :class="['pill', filterStatus==='OFFLINE'?'pill-offline':'']" @click="filterStatus='OFFLINE';loadMarkers()">⚫ 待新建</span>
          <span :class="['pill', filterStatus==='FAULT'?'pill-fault':'']" @click="filterStatus='FAULT';loadMarkers()">🔴 故障</span>
          <span :class="['pill', filterStatus==='MAINTENANCE'?'pill-maintenance':'']" @click="filterStatus='MAINTENANCE';loadMarkers()">🟡 维护中</span>
        </div>
      </div>
      <div class="toolbar-section toolbar-stats">
        <div class="stat-pill stat-pill-online"><span class="stat-dot dot-online"></span>{{ onlineCount }} 在线</div>
        <div class="stat-pill stat-pill-fault"><span class="stat-dot dot-fault"></span>{{ faultCount }} 故障</div>
        <div class="stat-pill stat-pill-maintenance"><span class="stat-dot dot-maintenance"></span>{{ maintenanceCount }} 维护中</div>
        <div class="stat-pill stat-pill-offline"><span class="stat-dot dot-offline"></span>{{ offlineCount }} 待新建</div>
        <el-button circle @click="refreshMap" class="refresh-btn"><el-icon><Refresh /></el-icon></el-button>
      </div>
    </div>

    <!-- 搜索下拉 -->
    <transition name="el-zoom-in-top">
      <div v-if="searchResults.length > 0 && searchKeyword" class="search-dropdown">
        <div class="search-item" v-for="item in searchResults" :key="item.id" @click="onSelectDevice(item)">
          <span class="search-dot" :style="{ background: statusColor(item.status) }"></span>
          <div class="search-info">
            <div class="search-name"><b>{{ item.code }}</b> {{ item.name }}</div>
            <div class="search-loc">{{ item.location || '' }}</div>
          </div>
          <el-tag :type="statusTag(item.status)" size="small">{{ statusText(item.status) }}</el-tag>
        </div>
      </div>
    </transition>

    <!-- 地图 -->
    <div ref="mapEl" class="map-container"></div>

    <!-- 加载态 -->
    <div v-if="loading" class="map-loading"><div class="spinner"></div><span>加载中...</span></div>

    <!-- 设备详情面板 -->
    <transition name="slide-right">
      <div v-if="selectedDevice" class="device-panel">
        <div class="panel-header">
          <div class="panel-dot" :style="{ background: statusColor(selectedDevice.status) }"></div>
          <div class="panel-title-wrap">
            <div class="panel-name">{{ selectedDevice.name }}</div>
            <div class="panel-code">{{ selectedDevice.code }}</div>
          </div>
          <el-tag :type="statusTag(selectedDevice.status)" size="small" effect="dark">{{ statusText(selectedDevice.status) }}</el-tag>
          <el-button text @click="closePanel" class="panel-close">✕</el-button>
        </div>
        <div class="panel-body">
          <div class="panel-field" v-for="f in deviceFields" :key="f.key">
            <span class="field-label">{{ f.label }}</span>
            <span class="field-value">{{ f.value }}</span>
          </div>
          <div v-if="devicePhotos.length" class="panel-photos">
            <div class="photos-title">📷 现场照片</div>
            <div class="photos-grid">
              <el-image v-for="(p,i) in devicePhotos" :key="i" :src="p.url" :preview-src-list="devicePhotos.map(x=>x.url)" :initial-index="i" fit="cover" class="photo-thumb" />
            </div>
          </div>
        </div>
        <div v-if="activeTicket" class="panel-ticket" @click="$router.push(`/tickets/${activeTicket.id}`)">
          <div class="ticket-badge" :class="'badge-' + activeTicket.status.toLowerCase()">{{ statusText(activeTicket.status) }}</div>
          <div class="ticket-info">
            <div class="ticket-no">{{ activeTicket.ticketNo }}</div>
            <div class="ticket-title">{{ activeTicket.title }}</div>
          </div>
          <span class="ticket-arrow">→</span>
        </div>
        <div class="panel-actions">
          <el-button v-if="activeTicket" type="warning" size="small" @click="$router.push(`/tickets/${activeTicket.id}`)">📋 查看工单</el-button>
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
const activeTicket = ref<any>(null);
const devicePhotos = ref<any[]>([]);
const regions = ref<any[]>([]);
const allCategories = ref<any[]>([]);
let map: L.Map | null = null;
let markersLayer: L.LayerGroup | null = null;
let hlMarker: L.Marker | null = null;

const onlineCount = computed(() => devices.value.filter(d => d.status === 'ONLINE').length);
const faultCount = computed(() => devices.value.filter(d => d.status === 'FAULT').length);
const maintenanceCount = computed(() => devices.value.filter(d => d.status === 'MAINTENANCE').length);
const offlineCount = computed(() => devices.value.filter(d => d.status === 'OFFLINE').length);
const filteredProjects = computed(() => {
  if (!filterRegion.value) return allCategories.value.filter(c => c.level === 2);
  return allCategories.value.filter(c => c.level === 2 && c.parentId === filterRegion.value);
});

const statusColor = (s: string) => ({ ONLINE:'#67c23a', OFFLINE:'#909399', FAULT:'#f56c6c', MAINTENANCE:'#e6a23c', DECOMMISSIONED:'#909399' }[s] || '#409eff');
const statusText = (s: string) => ({ ONLINE:'在线', OFFLINE:'待新建', FAULT:'故障', MAINTENANCE:'维护中' }[s] || s);
const statusTag = (s: string) => ({ ONLINE:'success', OFFLINE:'info', FAULT:'danger', MAINTENANCE:'warning' }[s] || '') as any;



const STEP_COLORS: Record<number,string> = { 1:'#3498db', 2:'#9b59b6', 3:'#1abc9c', 4:'#f39c12' };
function mkIcon(status: string, sz = 12, currentStep?: number) {
  // NEW_BUILD 设备按步骤显示不同颜色
  const c = (status==='OFFLINE' && currentStep && currentStep>=1 && currentStep<=4) ? STEP_COLORS[currentStep] : statusColor(status);
  const sh = status==='ONLINE'?'0 0 6px rgba(103,194,58,0.5)':status==='FAULT'?'0 0 6px rgba(245,108,108,0.5)':'0 1px 3px rgba(0,0,0,0.3)';
  return L.divIcon({ className:'mkr', html:`<div style="width:${sz}px;height:${sz}px;border-radius:50%;background:${c};border:2px solid #fff;box-shadow:${sh}"></div>`, iconSize:[sz+4,sz+4], iconAnchor:[(sz+4)/2,(sz+4)/2] });
}

const FM: Record<string,string> = { type:'类型', categoryName:'设备分类', location:'位置', ipAddress:'IP地址', manufacturer:'品牌', model:'型号', cableMeters:'放线(米)', powerType:'搭电方式', meterNo:'电表号', contactName:'联系人', contactPhone:'联系电话', poleInstalled:'立杆', remark:'备注', currentStep:'建设进度', installDate:'安装日期', createdAt:'创建时间' };
function buildFields(d: any) {
  const r: any[] = [];
  for (const [k,l] of Object.entries(FM)) {
    let v = d[k]; if (v==null||v==='') continue;
    if (k==='poleInstalled') v = v?'已立杆':'未立杆';
    else if (k==='installDate') v = v ? v.slice(0,10) : '';
    else if (k==='cableMeters') v = v+'m';
    else if (k==='powerType') v = {open_meter:'开表',negotiate:'协商',other:'其他'}[v]||v;
    // 开表时不显示联系人和联系方式
    if ((k==='contactName'||k==='contactPhone') && d.powerType==='open_meter') continue;
    if (k==='currentStep') v = '第'+v+'步（'+['','基础','放线','立杆','安装调试'][v]+'）';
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
      const [la,lo] = [d.latitude, d.longitude];
      const m = L.marker([la,lo], { icon: mkIcon(d.status, 12, d.currentStep) });
      m.on('click', () => onSelectDevice(d));
      markersLayer!.addLayer(m);
    });
    if (valid.length > 0) {
      const b = L.latLngBounds(valid.map((d:any) => { const [la,lo] = [d.latitude, d.longitude]; return [la,lo]; }));
      if (b.isValid()) map.fitBounds(b, {padding:[50,50], maxZoom:16});
    }
  } catch(e) { console.error(e); }
  finally { loading.value = false; }
}

function onRegionChange() { filterProject.value = ''; loadMarkers(); }

async function onSelectDevice(d: any) {
  searchResults.value = []; searchKeyword.value = '';
  try {
    const r = await deviceApi.detail(d.id);
    selectedDevice.value = r.data;
    deviceFields.value = buildFields(r.data);
    devicePhotos.value = [];
    if (r.data.referencePhoto) devicePhotos.value.push({ url: r.data.referencePhoto, label: '参考位置' });
    if (r.data.powerPhoto) devicePhotos.value.push({ url: r.data.powerPhoto, label: '接电位置' });
    // 提取活跃工单（未关闭的）
    const tickets = r.data.tickets || [];
    activeTicket.value = tickets.find((t: any) => ['PENDING','ASSIGNED','IN_PROGRESS','PENDING_REVIEW','REOPENED'].includes(t.status)) || null;
    showOnMap(r.data);
  } catch {
    selectedDevice.value = d;
    deviceFields.value = buildFields(d);
    devicePhotos.value = [];
    if (d.referencePhoto) devicePhotos.value.push({ url: d.referencePhoto, label: '参考位置' });
    if (d.powerPhoto) devicePhotos.value.push({ url: d.powerPhoto, label: '接电位置' });
    // 如果从 mapDevices 来的数据有 tickets 字段
    const tickets = d.tickets || [];
    activeTicket.value = tickets.find((t: any) => ['PENDING','ASSIGNED','IN_PROGRESS','PENDING_REVIEW','REOPENED'].includes(t.status)) || null;
    showOnMap(d);
  }
}

function showOnMap(d: any) {
  if (!map||!d.latitude||!d.longitude) return;
  if (hlMarker) map.removeLayer(hlMarker);
  const [la,lo] = [d.latitude, d.longitude];
  hlMarker = L.marker([la,lo], { icon: mkIcon(d.status||'ONLINE', 18) }).addTo(map);
  map.flyTo([la,lo], 17, {duration:0.5});
}

function closePanel() { selectedDevice.value = null; deviceFields.value = []; devicePhotos.value = []; activeTicket.value = null; if (hlMarker&&map) { map.removeLayer(hlMarker); hlMarker = null; } }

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
.map-page { position: relative; height: calc(100vh - 120px); display: flex; flex-direction: column; border-radius: 16px; overflow: hidden; background: #fff; box-shadow: 0 2px 12px rgba(0,0,0,0.04); }

.map-toolbar {
  display: flex; align-items: center; gap: 16px; padding: 12px 16px;
  background: #fff; border-bottom: 1px solid #f0f0f0; z-index: 10; flex-shrink: 0;
}
.toolbar-section { display: flex; align-items: center; gap: 8px; }
.toolbar-search { flex-shrink: 0; }
.toolbar-filters { flex: 1; display: flex; align-items: center; gap: 8px; }
.toolbar-stats { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

.status-pills { display: flex; gap: 4px; }
.pill {
  padding: 6px 14px; border-radius: 20px; font-size: 13px; cursor: pointer;
  background: #f5f5f5; color: #595959; transition: all 0.2s; white-space: nowrap;
  border: 1px solid transparent;
}
.pill:hover { background: #e6f7ff; color: #1890ff; }
.pill-active { background: #1890ff; color: #fff; border-color: #1890ff; }
.pill-online { background: #f6ffed; color: #52c41a; border-color: #b7eb8f; }
.pill-offline { background: #f5f7fa; color: #909399; border-color: #dcdfe6; }
.pill-fault { background: #fff2f0; color: #ff4d4f; border-color: #ffccc7; }
.pill-maintenance { background: #fff7e6; color: #fa8c16; border-color: #ffd591; }

.stat-pill {
  display: flex; align-items: center; gap: 6px; padding: 6px 12px;
  border-radius: 8px; font-size: 13px; font-weight: 500; background: #fafafa;
}
.stat-pill-online { color: #52c41a; }
.stat-pill-fault { color: #ff4d4f; }
.stat-pill-offline { color: #909399; }
.stat-pill-maintenance { color: #fa8c16; }
.stat-dot { width: 8px; height: 8px; border-radius: 50%; }
.dot-online { background: #52c41a; box-shadow: 0 0 6px rgba(82,196,26,0.4); }
.dot-fault { background: #ff4d4f; box-shadow: 0 0 6px rgba(255,77,79,0.4); }
.dot-offline { background: #909399; box-shadow: 0 0 6px rgba(144,147,153,0.4); }
.dot-maintenance { background: #fa8c16; box-shadow: 0 0 6px rgba(250,140,22,0.4); }

.search-dropdown {
  position: absolute; top: 60px; left: 16px; z-index: 20;
  width: 360px; max-height: 400px; overflow-y: auto;
  background: #fff; border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,0.15);
}
.search-item {
  display: flex; align-items: center; gap: 12px; padding: 12px 16px;
  cursor: pointer; transition: background 0.2s; border-bottom: 1px solid #fafafa;
}
.search-item:hover { background: #f0f9ff; }
.search-item:last-child { border-bottom: none; }
.search-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.search-info { flex: 1; min-width: 0; }
.search-name { font-size: 14px; color: #1a1a2e; }
.search-loc { font-size: 12px; color: #8c8c8c; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.map-container { flex: 1; z-index: 1; }

.map-loading {
  position: absolute; inset: 0; z-index: 5; background: rgba(255,255,255,0.8);
  display: flex; align-items: center; justify-content: center; gap: 12px; color: #8c8c8c;
}
.spinner { width: 24px; height: 24px; border: 3px solid #f0f0f0; border-top-color: #1890ff; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.device-panel {
  position: absolute; right: 0; top: 0; bottom: 0; width: 360px; z-index: 15;
  background: #fff; box-shadow: -8px 0 32px rgba(0,0,0,0.1);
  display: flex; flex-direction: column; overflow-y: auto;
}
.slide-right-enter-active, .slide-right-leave-active { transition: transform 0.3s ease; }
.slide-right-enter-from, .slide-right-leave-to { transform: translateX(100%); }

.panel-header { display: flex; align-items: center; gap: 12px; padding: 20px; border-bottom: 1px solid #f0f0f0; flex-shrink: 0; }
.panel-dot { width: 14px; height: 14px; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 8px rgba(0,0,0,0.15); }
.panel-title-wrap { flex: 1; min-width: 0; }
.panel-name { font-weight: 600; font-size: 16px; color: #1a1a2e; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.panel-code { font-size: 12px; color: #8c8c8c; font-family: monospace; }
.panel-close { font-size: 18px; color: #8c8c8c; flex-shrink: 0; }

.panel-body { padding: 16px 20px; flex: 1; }
.panel-field { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #fafafa; }
.panel-field:last-child { border-bottom: none; }
.field-label { font-size: 13px; color: #8c8c8c; flex-shrink: 0; }
.field-value { font-size: 13px; color: #1a1a2e; font-weight: 500; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 180px; }

.panel-ticket {
  display: flex; align-items: center; gap: 12px; padding: 14px 20px;
  margin: 0 16px 12px; background: #f6ffed; border-radius: 10px;
  cursor: pointer; transition: all 0.2s; border: 1px solid #b7eb8f;
}
.panel-ticket:hover { background: #d9f7be; }
.ticket-badge { font-size: 11px; padding: 3px 8px; border-radius: 4px; font-weight: 500; flex-shrink: 0; }
.badge-pending { background: #fffbe6; color: #d48806; }
.badge-assigned { background: #e6f7ff; color: #096dd9; }
.badge-in_progress, .badge-in-progress { background: #e6fffb; color: #08979c; }
.badge-pending_review, .badge-pending-review { background: #f9f0ff; color: #531dab; }
.ticket-info { flex: 1; min-width: 0; }
.ticket-no { font-size: 12px; color: #8c8c8c; font-family: monospace; }
.ticket-title { font-size: 13px; color: #1a1a2e; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ticket-arrow { font-size: 16px; color: #52c41a; font-weight: 600; }

.panel-actions { display: flex; gap: 8px; padding: 16px 20px; flex-shrink: 0; }
.panel-actions .el-button { flex: 1; }

:deep(.mkr) { background: none; border: none; }

.panel-photos { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f0f0f0; }
.photos-title { font-size: 13px; color: #8c8c8c; margin-bottom: 8px; }
.photos-grid { display: flex; gap: 8px; flex-wrap: wrap; }
.photo-thumb { width: 80px; height: 80px; border-radius: 8px; cursor: pointer; }
</style>
