<template>
  <div class="map-page">
    <!-- 顶部浮动工具栏 -->
    <div class="map-toolbar">
      <div class="toolbar-left">
        <el-input v-model="searchKeyword" placeholder="搜索设备..." clearable size="small" style="width: 260px" @input="onSearch" @clear="searchResults = []">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="toolbar-center">
        <el-radio-group v-model="filterStatus" size="small" @change="loadMapData">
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
        <el-button size="small" circle @click="loadMapData"><el-icon><Refresh /></el-icon></el-button>
      </div>
    </div>

    <!-- 搜索下拉 -->
    <div v-if="searchResults.length > 0 && searchKeyword" class="search-dropdown">
      <div class="search-item" v-for="item in searchResults" :key="item.id" @click="locateDevice(item)">
        <span class="dot" :style="{ background: statusColor(item.status) }"></span>
        <b>{{ item.code }}</b>&nbsp;{{ item.name }}
        <span class="search-loc">{{ item.location }}</span>
      </div>
    </div>

    <!-- 地图 -->
    <div id="map-container"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { deviceApi } from '@/api';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const searchKeyword = ref('');
const filterStatus = ref('');
const devices = ref<any[]>([]);
const searchResults = ref<any[]>([]);
let map: L.Map | null = null;
let markers: L.LayerGroup | null = null;

const onlineCount = computed(() => devices.value.filter(d => d.status === 'ONLINE').length);
const faultCount = computed(() => devices.value.filter(d => d.status === 'FAULT').length);
const offlineCount = computed(() => devices.value.filter(d => d.status === 'OFFLINE' || d.status === 'MAINTENANCE').length);

const statusColor = (s: string) => ({ ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c', MAINTENANCE: '#e6a23c' }[s] || '#409eff');
const statusText = (s: string) => ({ ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中' }[s] || s);

function createMarkerIcon(status: string) {
  const color = statusColor(status);
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color};width:18px;height:18px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

async function loadMapData() {
  const res = await deviceApi.mapDevices(searchKeyword.value || undefined, filterStatus.value || undefined);
  let data = res.data;
  if (filterStatus.value) data = data.filter((d: any) => d.status === filterStatus.value);
  devices.value = data;
  if (!map || !markers) return;
  markers.clearLayers();
  data.forEach((device: any) => {
    if (!device.latitude || !device.longitude) return;
    const marker = L.marker([device.latitude, device.longitude], { icon: createMarkerIcon(device.status) });
    marker.bindPopup(`
      <div style="min-width:180px">
        <div style="font-weight:600;margin-bottom:6px">${device.name}</div>
        <div style="color:#888;font-size:12px;margin:3px 0">编号: ${device.code}</div>
        <div style="color:#888;font-size:12px;margin:3px 0">位置: ${device.location || '-'}</div>
        <div style="margin-top:6px"><span style="background:${statusColor(device.status)};color:#fff;padding:2px 8px;border-radius:4px;font-size:11px">${statusText(device.status)}</span></div>
      </div>
    `);
    markers!.addLayer(marker);
  });
  if (data.length > 0) {
    const bounds = L.latLngBounds(data.filter((d: any) => d.latitude && d.longitude).map((d: any) => [d.latitude, d.longitude] as [number, number]));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40] });
  }
}

async function onSearch() {
  if (!searchKeyword.value) { searchResults.value = []; loadMapData(); return; }
  const res = await deviceApi.search(searchKeyword.value);
  searchResults.value = res.data;
}

function locateDevice(device: any) {
  searchResults.value = [];
  searchKeyword.value = '';
  if (!map || !device.latitude || !device.longitude) return;
  map.setView([device.latitude, device.longitude], 18);
  if (!markers) return;
  markers.eachLayer((layer: any) => {
    const latlng = layer.getLatLng();
    if (latlng.lat === device.latitude && latlng.lng === device.longitude) layer.openPopup();
  });
}

onMounted(() => {
  map = L.map('map-container', { center: [30.456, 106.63], zoom: 14, zoomControl: false });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('/api/tiles/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
  markers = L.layerGroup().addTo(map);
  loadMapData();
});

onUnmounted(() => { map?.remove(); map = null; });
</script>

<style scoped>
.map-page {
  position: relative;
  height: calc(100vh - 60px);
  border-radius: 12px;
  overflow: hidden;
}

#map-container {
  width: 100%;
  height: 100%;
}

.map-toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-radius: 10px;
  padding: 8px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.6);
}

.toolbar-left { flex-shrink: 0; }
.toolbar-center { flex: 1; display: flex; justify-content: center; }
.toolbar-right {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #666;
}

.stat-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-left: 8px;
}
.stat-dot.online { background: #67c23a; }
.stat-dot.fault { background: #f56c6c; }
.stat-dot.offline { background: #909399; }

.search-dropdown {
  position: absolute;
  top: 56px;
  left: 12px;
  z-index: 1001;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.12);
  max-height: 320px;
  overflow-y: auto;
  width: 320px;
  border: 1px solid #ebeef5;
}

.search-item {
  padding: 10px 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  border-bottom: 1px solid #f5f5f5;
}
.search-item:hover { background: #f5f7fa; }

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.search-loc {
  margin-left: auto;
  color: #bbb;
  font-size: 12px;
  white-space: nowrap;
}
</style>
