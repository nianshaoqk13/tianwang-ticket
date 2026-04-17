<template>
  <div>
    <el-card class="card-container" style="margin-bottom: 16px">
      <div style="display: flex; gap: 16px; align-items: center">
        <el-input v-model="searchKeyword" placeholder="搜索设备名称、编号、位置..." clearable style="width: 400px" @input="onSearch">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-select v-model="filterStatus" clearable placeholder="设备状态" style="width: 130px" @change="loadMapData">
          <el-option label="在线" value="ONLINE" /><el-option label="离线" value="OFFLINE" /><el-option label="故障" value="FAULT" /><el-option label="维护中" value="MAINTENANCE" />
        </el-select>
        <el-button type="primary" @click="loadMapData">刷新</el-button>
        <el-tag type="success">在线 {{ onlineCount }}</el-tag>
        <el-tag type="danger">故障 {{ faultCount }}</el-tag>
        <el-tag type="info">离线 {{ offlineCount }}</el-tag>
      </div>

      <!-- 联想搜索结果 -->
      <div v-if="searchResults.length > 0 && searchKeyword" class="search-dropdown">
        <div class="search-item" v-for="item in searchResults" :key="item.id" @click="locateDevice(item)">
          <el-tag :type="statusType(item.status)" size="small" style="margin-right: 8px">{{ statusText(item.status) }}</el-tag>
          <b>{{ item.code }}</b> {{ item.name }}
          <span class="search-location">{{ item.location }}</span>
        </div>
      </div>
    </el-card>

    <el-card class="card-container" style="padding: 0">
      <div id="map-container" style="height: calc(100vh - 260px); border-radius: 8px"></div>
    </el-card>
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

const statusType = (s: string) => ({ ONLINE: 'success', OFFLINE: 'info', FAULT: 'danger', MAINTENANCE: 'warning' }[s] || '');
const statusText = (s: string) => ({ ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中' }[s] || s);

// 状态对应颜色
const statusColor = (s: string) => ({ ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c', MAINTENANCE: '#e6a23c' }[s] || '#409eff');

function createMarkerIcon(status: string) {
  const color = statusColor(status);
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color};width:24px;height:24px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

async function loadMapData() {
  const res = await deviceApi.mapDevices(searchKeyword.value || undefined);
  let data = res.data;
  if (filterStatus.value) data = data.filter((d: any) => d.status === filterStatus.value);
  devices.value = data;

  if (!map || !markers) return;
  markers.clearLayers();

  data.forEach((device: any) => {
    if (!device.latitude || !device.longitude) return;
    const marker = L.marker([device.latitude, device.longitude], { icon: createMarkerIcon(device.status) });
    marker.bindPopup(`
      <div style="min-width:200px">
        <h4 style="margin:0 0 8px">${device.name}</h4>
        <p style="margin:4px 0;color:#666"><b>编号:</b> ${device.code}</p>
        <p style="margin:4px 0;color:#666"><b>类型:</b> ${device.type}</p>
        <p style="margin:4px 0;color:#666"><b>位置:</b> ${device.location}</p>
        <p style="margin:4px 0"><span style="background:${statusColor(device.status)};color:#fff;padding:2px 8px;border-radius:4px;font-size:12px">${statusText(device.status)}</span></p>
      </div>
    `);
    markers!.addLayer(marker);
  });

  // 自动调整视野
  if (data.length > 0) {
    const bounds = L.latLngBounds(data.filter((d: any) => d.latitude && d.longitude).map((d: any) => [d.latitude, d.longitude] as [number, number]));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [50, 50] });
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

  // 高亮该设备
  if (!markers) return;
  markers.eachLayer((layer: any) => {
    const latlng = layer.getLatLng();
    if (latlng.lat === device.latitude && latlng.lng === device.longitude) {
      layer.openPopup();
    }
  });
}

onMounted(() => {
  map = L.map('map-container', {
    center: [39.912, 116.390],
    zoom: 13,
  });

  // 使用 OpenStreetMap（免费，无需 API key）
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  markers = L.layerGroup().addTo(map);
  loadMapData();
});

onUnmounted(() => { map?.remove(); map = null; });
</script>

<style scoped>
.search-dropdown {
  position: absolute;
  z-index: 1000;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  max-height: 300px;
  overflow-y: auto;
  margin-top: 8px;
  width: 500px;
}

.search-item {
  padding: 12px 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
}

.search-item:hover {
  background: #f5f7fa;
}

.search-location {
  margin-left: auto;
  color: #909399;
  font-size: 12px;
}
</style>
