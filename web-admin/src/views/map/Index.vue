<template>
  <div class="map-page">
    <!-- 顶部浮动工具栏 -->
    <div class="map-toolbar">
      <div class="toolbar-left">
        <el-input v-model="searchKeyword" placeholder="搜索设备..." clearable size="small" style="width: 220px" @input="onSearch" @clear="onClearSearch">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="toolbar-center">
        <el-select v-model="filterRegion" placeholder="区域" clearable size="small" style="width: 110px" @change="onRegionChange">
          <el-option v-for="r in regions" :key="r.id" :label="r.name" :value="r.id" />
        </el-select>
        <el-select v-model="filterProject" placeholder="项目" clearable size="small" style="width: 130px" @change="loadMarkers">
          <el-option v-for="p in filteredProjects" :key="p.id" :label="p.name" :value="p.id" />
        </el-select>
        <el-radio-group v-model="filterStatus" size="small" @change="loadMarkers">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button value="ONLINE">在线</el-radio-button>
          <el-radio-button value="OFFLINE">离线</el-radio-button>
          <el-radio-button value="FAULT">故障</el-radio-button>
          <el-radio-button value="MAINTENANCE">维护中</el-radio-button>
        </el-radio-group>
      </div>
      <div class="toolbar-right">
        <span class="stat-dot online"></span>{{ onlineCount }}
        <span class="stat-dot fault"></span>{{ faultCount }}
        <span class="stat-dot offline"></span>{{ offlineCount }}
        <el-button size="small" circle @click="refreshMap"><el-icon><Refresh /></el-icon></el-button>
      </div>
    </div>

    <!-- 搜索下拉 -->
    <div v-if="searchResults.length > 0 && searchKeyword" class="search-dropdown">
      <div class="search-item" v-for="item in searchResults" :key="item.id" @click="onSelectDevice(item)">
        <span class="dot" :style="{ background: statusColor(item.status) }"></span>
        <b>{{ item.code }}</b>&nbsp;{{ item.name }}
        <span class="search-loc">{{ item.location }}</span>
      </div>
    </div>

    <!-- 地图 -->
    <div id="map-container"></div>

    <!-- 设备详情面板 -->
    <transition name="slide-right">
      <div v-if="selectedDevice" class="device-panel">
        <div class="panel-header">
          <div class="panel-dot" :style="{ background: statusColor(selectedDevice.status) }"></div>
          <div class="panel-title-wrap">
            <div class="panel-name">{{ selectedDevice.name }}</div>
            <div class="panel-code">{{ selectedDevice.code }}</div>
          </div>
          <el-button text @click="closePanel" style="font-size: 18px; padding: 4px">✕</el-button>
        </div>
        <div class="panel-body">
          <div class="panel-field" v-for="f in deviceFields" :key="f.key">
            <span class="field-label">{{ f.label }}</span>
            <span class="field-value" :class="{ 'status-tag': f.key === 'status' }" :style="f.key === 'status' ? { color: statusColor(selectedDevice.status) } : {}">{{ f.value }}</span>
          </div>
        </div>
        <div class="panel-actions">
          <el-button type="primary" plain size="small" @click="openInNewTab('/devices/list')">📋 设备详情</el-button>
          <el-button type="success" plain size="small" @click="openInNewTab('/tickets/create')">📝 创建工单</el-button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { deviceApi, categoryApi } from '@/api';
import { useRouter } from 'vue-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const router = useRouter();
const searchKeyword = ref('');
const filterStatus = ref('');
const filterRegion = ref('');
const filterProject = ref('');
const devices = ref<any[]>([]);
const searchResults = ref<any[]>([]);
const selectedDevice = ref<any>(null);
const deviceFields = ref<{ key: string; label: string; value: string }[]>([]);
const regions = ref<any[]>([]);
const allCategories = ref<any[]>([]);
let map: L.Map | null = null;
let markers: L.LayerGroup | null = null;
let singleMarker: L.Marker | null = null;

const onlineCount = computed(() => devices.value.filter(d => d.status === 'ONLINE').length);
const faultCount = computed(() => devices.value.filter(d => d.status === 'FAULT').length);
const offlineCount = computed(() => devices.value.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length);

const filteredProjects = computed(() => {
  if (!filterRegion.value) return allCategories.value.filter(c => c.level === 2);
  return allCategories.value.filter(c => c.level === 2 && c.parentId === filterRegion.value);
});

const statusColor = (s: string) => ({ ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c', MAINTENANCE: '#e6a23c' }[s] || '#409eff');
const statusText = (s: string) => ({ ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中' }[s] || s);



function transformLat(lng: number, lat: number): number {
  let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng));
  ret += ((20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(lat * Math.PI) + 40.0 * Math.sin((lat / 3.0) * Math.PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((lat / 12.0) * Math.PI) + 320.0 * Math.sin((lat * Math.PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}
function transformLng(lng: number, lat: number): number {
  let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng));
  ret += ((20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(lng * Math.PI) + 40.0 * Math.sin((lng / 3.0) * Math.PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((lng / 12.0) * Math.PI) + 300.0 * Math.sin((lng / 30.0) * Math.PI)) * 2.0) / 3.0;
  return ret;
}
// WGS84 to GCJ-02 坐标转换（GPS → 腾讯/高德）
function wgs84ToGcj02(lng: number, lat: number): [number, number] {
  if (outOfChina(lng, lat)) return [lat, lng];
  const a = 6378245.0;
  const ee = 0.00669342162296594323;
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * Math.PI;
  let magic = Math.sin(radLat);
  magic = 1 - ee * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((a * (1 - ee)) / (magic * sqrtMagic)) * Math.PI);
  dLng = (dLng * 180.0) / ((a / sqrtMagic) * Math.cos(radLat) * Math.PI);
  return [lat + dLat, lng + dLng];
}
function outOfChina(lng: number, lat: number): boolean {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

const FIELD_MAP: Record<string, string> = {
  type: '类型', location: '位置', status: '状态', ipAddress: 'IP地址',
  manufacturer: '品牌', model: '型号', cableMeters: '放线(米)', powerType: '搭电方式',
  meterNo: '电表号', contactName: '联系人', contactPhone: '联系电话',
  poleInstalled: '立杆', remark: '备注', installDate: '安装日期',
  categoryName: '设备分类',
};

function buildFields(device: any) {
  const fields: { key: string; label: string; value: string }[] = [];
  for (const [key, label] of Object.entries(FIELD_MAP)) {
    let val = device[key];
    if (val === null || val === undefined || val === '') continue;
    if (key === 'status') val = statusText(val);
    else if (key === 'poleInstalled') val = val ? '已立杆' : '未立杆';
    else if (key === 'installDate' && typeof val === 'string') val = val.split('T')[0];
    else if (key === 'cableMeters') val = val + 'm';
    else if (key === 'powerType') {
      const pt: any = { open_meter: '开表', negotiate: '协商用电', other: '其他' };
      val = pt[val] || val;
    }
    fields.push({ key, label, value: String(val) });
  }
  return fields;
}

function createIcon(status: string) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${statusColor(status)};width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35)"></div>`,
    iconSize: [14, 14], iconAnchor: [7, 7],
  });
}

// 加载区域和分类
async function loadCategories() {
  try {
    const [regionsRes, listRes] = await Promise.all([
      categoryApi.regions(),
      categoryApi.list(),
    ]);
    regions.value = regionsRes.data || [];
    allCategories.value = listRes.data || [];
  } catch (e) {
    console.error('加载分类失败', e);
  }
}

// 核心：加载 marker 到地图（默认显示全部）
async function loadMarkers() {
  if (!map || !markers) return;
  if (singleMarker) { map.removeLayer(singleMarker); singleMarker = null; }
  markers.clearLayers();

  // 确定筛选的 categoryId
  let categoryId = filterProject.value || filterRegion.value || undefined;

  try {
    const res = await deviceApi.mapDevices(undefined, filterStatus.value || undefined, categoryId);
    devices.value = res.data;

    const validDevices = res.data.filter((d: any) => d.latitude && d.longitude);
    validDevices.forEach((device: any) => {
      const [gcjLat, gcjLng] = wgs84ToGcj02(device.longitude, device.latitude);
      const marker = L.marker([gcjLat, gcjLng], { icon: createIcon(device.status) });
      marker.on('click', () => onSelectDevice(device));
      markers!.addLayer(marker);
    });

    if (validDevices.length > 0) {
      const bounds = L.latLngBounds(validDevices.map((d: any) => {
        const [gcjLat, gcjLng] = wgs84ToGcj02(d.longitude, d.latitude);
        return [gcjLat, gcjLng] as [number, number];
      }));
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40] });
    }
  } catch (e) {
    console.error('加载设备失败', e);
  }
}

function onRegionChange() {
  filterProject.value = '';
  loadMarkers();
}

function showDeviceOnMap(device: any) {
  if (!map) return;
  if (singleMarker) { map.removeLayer(singleMarker); singleMarker = null; }
  if (!device.latitude || !device.longitude) return;
  const [gcjLat, gcjLng] = wgs84ToGcj02(device.longitude, device.latitude);
  singleMarker = L.marker([gcjLat, gcjLng], { icon: createIcon(device.status || 'ONLINE') }).addTo(map!);
  map.setView([gcjLat, gcjLng], 17);
}

async function onSelectDevice(device: any) {
  searchResults.value = [];
  searchKeyword.value = '';
  try {
    const res = await deviceApi.detail(device.id);
    selectedDevice.value = res.data;
    deviceFields.value = buildFields(res.data);
    showDeviceOnMap(res.data);
  } catch {
    selectedDevice.value = device;
    deviceFields.value = buildFields(device);
    showDeviceOnMap(device);
  }
}

function closePanel() {
  selectedDevice.value = null;
  deviceFields.value = [];
  if (singleMarker && map) { map.removeLayer(singleMarker); singleMarker = null; }
}

async function onSearch() {
  if (!searchKeyword.value) { searchResults.value = []; return; }
  const res = await deviceApi.search(searchKeyword.value);
  searchResults.value = res.data;
}

function onClearSearch() {
  searchResults.value = [];
}

function refreshMap() {
  closePanel();
  filterStatus.value = '';
  filterRegion.value = '';
  filterProject.value = '';
  loadMarkers();
}

function openInNewTab(path: string) {
  const route = router.resolve({ path });
  window.open(route.href, '_blank');
}

onMounted(async () => {
  map = L.map('map-container', { center: [30.46, 106.63], zoom: 13, zoomControl: false });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('/api/tiles/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '高德地图' }).addTo(map);
  markers = L.layerGroup().addTo(map);
  await loadCategories();
  loadMarkers(); // 默认加载全部
});

onUnmounted(() => { map?.remove(); map = null; });
</script>

<style scoped>
.map-page { position: relative; height: calc(100vh - 60px); border-radius: 12px; overflow: hidden; }
#map-container { width: 100%; height: 100%; }

.map-toolbar {
  position: absolute; top: 12px; left: 12px; right: 12px; z-index: 1000;
  display: flex; align-items: center; gap: 10px;
  background: rgba(255,255,255,0.92); backdrop-filter: blur(12px);
  border-radius: 10px; padding: 8px 14px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.1); border: 1px solid rgba(255,255,255,0.6);
}
.toolbar-left { flex-shrink: 0; }
.toolbar-center { flex: 1; display: flex; align-items: center; gap: 8px; justify-content: center; }
.toolbar-right { flex-shrink: 0; display: flex; align-items: center; gap: 6px; font-size: 13px; color: #666; }

.stat-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-left: 8px; }
.stat-dot.online { background: #67c23a; }
.stat-dot.fault { background: #f56c6c; }
.stat-dot.offline { background: #909399; }

.search-dropdown {
  position: absolute; top: 56px; left: 12px; z-index: 1001;
  background: #fff; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.12);
  max-height: 320px; overflow-y: auto; width: 320px; border: 1px solid #ebeef5;
}
.search-item { padding: 10px 14px; cursor: pointer; display: flex; align-items: center; gap: 6px; font-size: 13px; border-bottom: 1px solid #f5f5f5; }
.search-item:hover { background: #f5f7fa; }
.dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.search-loc { margin-left: auto; color: #bbb; font-size: 12px; white-space: nowrap; }

.device-panel {
  position: absolute; top: 68px; right: 12px; z-index: 1000;
  width: 320px; max-height: calc(100vh - 140px); overflow-y: auto;
  background: rgba(255,255,255,0.95); backdrop-filter: blur(12px);
  border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.12);
  border: 1px solid rgba(255,255,255,0.6);
}
.panel-header {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 16px; border-bottom: 1px solid #f0f0f0;
}
.panel-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.panel-title-wrap { flex: 1; min-width: 0; }
.panel-name { font-size: 15px; font-weight: 600; color: #303133; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.panel-code { font-size: 12px; color: #909399; margin-top: 2px; }
.panel-body { padding: 8px 16px; }
.panel-field { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid #f8f8f8; }
.panel-field:last-child { border-bottom: none; }
.field-label { font-size: 13px; color: #909399; flex-shrink: 0; }
.field-value { font-size: 13px; color: #303133; text-align: right; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.field-value.status-tag { font-weight: 600; }
.panel-actions { display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid #f0f0f0; }
.panel-actions .el-button { flex: 1; }
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.3s ease; }
.slide-right-enter-from, .slide-right-leave-to { transform: translateX(100%); opacity: 0; }
</style>
