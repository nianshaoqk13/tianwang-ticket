<template>
  <div class="dashboard">
    <!-- Welcome header -->
    <div class="welcome-bar">
      <div>
        <h2 class="welcome-title">运维数据看板</h2>
        <p class="welcome-sub">实时监控系统运行状态</p>
      </div>
      <div class="welcome-right">
        <div class="perf-badges">
          <el-tag type="success" effect="plain" size="large">
            完成率 {{ performance.completionRate }}%
          </el-tag>
          <el-tag type="info" effect="plain" size="large">
            平均解决 {{ performance.avgResolveHours }}h
          </el-tag>
        </div>
        <el-tag type="info" effect="plain" size="large">
          <el-icon style="margin-right: 4px"><Clock /></el-icon>
          {{ currentTime }}
        </el-tag>
      </div>
    </div>

    <!-- Stats cards - row 1 -->
    <div class="stats-row">
      <div class="stat-card stat-card-active" @click="$router.push('/tickets/list')">
        <div class="stat-icon"><el-icon size="28"><Tickets /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.active }}</div>
          <div class="stat-label">活跃工单</div>
        </div>
      </div>
      <div class="stat-card stat-card-pending" @click="$router.push('/tickets/list?status=PENDING')">
        <div class="stat-icon"><el-icon size="28"><Clock /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.pending }}</div>
          <div class="stat-label">待处理</div>
        </div>
        <div class="stat-pulse" v-if="stats.pending > 0"></div>
      </div>
      <div class="stat-card stat-card-progress" @click="$router.push('/tickets/list?status=IN_PROGRESS')">
        <div class="stat-icon"><el-icon size="28"><Refresh /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.inProgress }}</div>
          <div class="stat-label">处理中</div>
        </div>
      </div>
      <div class="stat-card stat-card-review" @click="$router.push('/tickets/list?status=PENDING_REVIEW')">
        <div class="stat-icon"><el-icon size="28"><CircleCheck /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.pendingReview }}</div>
          <div class="stat-label">待审核</div>
        </div>
      </div>
    </div>

    <!-- Stats cards - row 2 -->
    <div class="stats-row stats-row-secondary">
      <div class="stat-card-mini" @click="$router.push('/tickets/list?priority=URGENT')">
        <div class="stat-mini-icon stat-mini-urgent"><el-icon size="18"><Warning /></el-icon></div>
        <div>
          <div class="stat-mini-value">{{ stats.urgent }}</div>
          <div class="stat-mini-label">紧急</div>
        </div>
        <div class="stat-pulse stat-pulse-red" v-if="stats.urgent > 0"></div>
      </div>
      <div class="stat-card-mini" @click="$router.push('/tickets/list?status=REOPENED')">
        <div class="stat-mini-icon stat-mini-reopened"><el-icon size="18"><RefreshLeft /></el-icon></div>
        <div>
          <div class="stat-mini-value">{{ stats.reopened }}</div>
          <div class="stat-mini-label">已重开</div>
        </div>
      </div>
      <div class="stat-card-mini">
        <div class="stat-mini-icon stat-mini-today"><el-icon size="18"><Calendar /></el-icon></div>
        <div>
          <div class="stat-mini-value">{{ stats.today }}</div>
          <div class="stat-mini-label">今日新增</div>
        </div>
      </div>
      <div class="stat-card-mini">
        <div class="stat-mini-icon stat-mini-month"><el-icon size="18"><DataLine /></el-icon></div>
        <div>
          <div class="stat-mini-value">{{ stats.month }}</div>
          <div class="stat-mini-label">本月新增</div>
        </div>
      </div>
      <div class="stat-card-mini stat-card-mini-device" @click="$router.push('/devices')">
        <div class="stat-mini-icon stat-mini-device"><el-icon size="18"><Monitor /></el-icon></div>
        <div>
          <div class="stat-mini-value">{{ deviceStats.onlineRate }}%</div>
          <div class="stat-mini-label">在线率 ({{ deviceStats.online }}/{{ deviceStats.total }})</div>
        </div>
      </div>
    </div>

    <!-- Charts row -->
    <div class="charts-row">
      <div class="chart-card chart-card-wide">
        <div class="chart-header">
          <h3>工单趋势</h3>
          <el-radio-group v-model="trendDays" size="small" @change="loadTrend">
            <el-radio-button :value="7">7天</el-radio-button>
            <el-radio-button :value="30">30天</el-radio-button>
          </el-radio-group>
        </div>
        <v-chart :option="trendChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header"><h3>工单类型</h3></div>
        <v-chart :option="typeChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header"><h3>设备状态</h3></div>
        <v-chart :option="deviceChartOption" style="height: 300px;" autoresize />
        <div class="device-summary">
          <span class="dot dot-green"></span>在线 {{ deviceStats.online }}
          <span class="dot dot-yellow"></span>维护 {{ deviceStats.maintenance }}
          <span class="dot dot-red"></span>故障 {{ deviceStats.fault }}
          <span class="dot dot-gray"></span>离线 {{ deviceStats.offline }}
        </div>
      </div>
    </div>

    <!-- Technician workload -->
    <el-card class="card-container" style="margin-top: 16px" v-if="techStats.length > 0">
      <template #header>
        <div class="card-header-flex">
          <span class="card-header-title">
            <el-icon style="margin-right: 6px"><User /></el-icon>技术员工作量
          </span>
        </div>
      </template>
      <div class="tech-stats-grid">
        <div class="tech-stat-card" v-for="tech in techStats" :key="tech.id">
          <div class="tech-avatar">{{ tech.realName?.charAt(0) || '?' }}</div>
          <div class="tech-info">
            <div class="tech-name">{{ tech.realName }}</div>
            <div class="tech-counts">
              <el-tag type="warning" size="small">{{ tech.activeTickets }} 进行中</el-tag>
              <el-tag type="info" size="small" style="margin-left: 4px">{{ tech.closedTickets }} 已完成</el-tag>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- Recent tickets -->
    <el-card class="card-container" style="margin-top: 16px">
      <template #header>
        <div class="card-header-flex">
          <span class="card-header-title">最近工单</span>
          <el-button text type="primary" @click="$router.push('/tickets/list')">查看全部 →</el-button>
        </div>
      </template>
      <el-table :data="recentTickets" size="small" v-loading="loading" :row-class-name="tableRowClass" empty-text="暂无工单数据">
        <el-table-column label="工单号" prop="ticketNo" width="140">
          <template #default="{ row }">
            <el-link type="primary" @click="$router.push('/tickets/' + row.id)">{{ row.ticketNo }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="标题" prop="title" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><el-tag :type="statusType(row.status)" size="small" effect="dark">{{ statusText(row.status) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="优先级" width="80">
          <template #default="{ row }"><el-tag :type="priorityType(row.priority)" size="small" effect="plain">{{ priorityText(row.priority) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="指派人" width="100">
          <template #default="{ row }">{{ row.assignee?.realName || '-' }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="130">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('MM-DD HH:mm') }}</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue';
import { dashboardApi } from '@/api';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import dayjs from 'dayjs';

use([CanvasRenderer, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent]);

const loading = ref(false);
const stats = ref({ pending: 0, inProgress: 0, today: 0, urgent: 0, pendingReview: 0, completed: 0, closed: 0, reopened: 0, active: 0, month: 0, assigned: 0 });
const deviceStats = ref({ total: 0, online: 0, offline: 0, fault: 0, maintenance: 0, onlineRate: 0 });
const performance = ref({ avgResolveHours: 0, completionRate: 0 });
const recentTickets = ref<any[]>([]);
const techStats = ref<any[]>([]);
const trendData = ref<any[]>([]);
const typeData = ref<any[]>([]);
const trendDays = ref(7);
const currentTime = ref(dayjs().format('HH:mm:ss'));

let timer: any = null;

const statusMap: Record<string, any> = {
  PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' },
  IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' },
  CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' },
};
const priorityMap: Record<string, any> = {
  LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' },
  HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' },
};
const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';

function tableRowClass({ row }: any) {
  return row.priority === 'URGENT' ? 'urgent-row' : '';
}

const trendChartOption = computed(() => ({
  tooltip: { trigger: 'axis', backgroundColor: 'rgba(26,26,46,0.9)', borderColor: '#1890ff', textStyle: { color: '#fff', fontSize: 12 } },
  legend: { data: ['新建', '完成'], textStyle: { color: '#8c8c8c' }, top: 0 },
  grid: { left: 40, right: 20, bottom: 30, top: 40 },
  xAxis: { type: 'category', data: trendData.value.map(d => d.date.slice(5)), axisLine: { lineStyle: { color: '#e8e8e8' } }, axisLabel: { color: '#8c8c8c', fontSize: 11 } },
  yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f0f0f0' } }, axisLabel: { color: '#8c8c8c' } },
  series: [
    { name: '新建', type: 'line', data: trendData.value.map(d => d.total), smooth: true, symbol: 'circle', symbolSize: 6, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(24,144,255,0.3)' }, { offset: 1, color: 'rgba(24,144,255,0.02)' }] } }, itemStyle: { color: '#1890ff' }, lineStyle: { width: 2.5 } },
    { name: '完成', type: 'line', data: trendData.value.map(d => d.completed), smooth: true, symbol: 'circle', symbolSize: 6, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(103,194,58,0.3)' }, { offset: 1, color: 'rgba(103,194,58,0.02)' }] } }, itemStyle: { color: '#67c23a' }, lineStyle: { width: 2.5 } },
  ],
}));

const typeChartOption = computed(() => ({
  tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(26,26,46,0.9)', borderColor: '#1890ff', textStyle: { color: '#fff' } },
  color: ['#1890ff', '#36cfc9', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#bfbfbf'],
  series: [{ type: 'pie', radius: ['45%', '72%'], center: ['50%', '52%'], avoidLabelOverlap: true, label: { show: true, fontSize: 11, color: '#595959' }, labelLine: { lineStyle: { color: '#e8e8e8' } }, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data: typeData.value }],
}));

const deviceChartOption = computed(() => {
  const d = deviceStats.value;
  const colors = ['#67c23a', '#909399', '#f56c6c', '#faad14'];
  const names = ['在线', '待新建', '故障', '维护中'];
  const values = [d.online, d.offline, d.fault, d.maintenance];
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(26,26,46,0.9)', borderColor: '#67c23a', textStyle: { color: '#fff' } },
    series: [{ type: 'pie', radius: ['45%', '72%'], center: ['50%', '52%'], label: { show: true, fontSize: 11, color: '#595959' }, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data: values.map((v, i) => ({ name: names[i], value: v, itemStyle: { color: colors[i] } })) }],
  };
});

async function loadTrend() {
  const res = await dashboardApi.trend(trendDays.value);
  trendData.value = res.data;
}

onMounted(async () => {
  loading.value = true;
  try {
    const [statsRes, recentRes, trendRes, typesRes, techRes] = await Promise.all([
      dashboardApi.stats(), dashboardApi.recentTickets(8), dashboardApi.trend(7), dashboardApi.types(), dashboardApi.technicianStats().catch(() => ({ data: [] })),
    ]);
    const d = statsRes.data;
    stats.value = { pending: d.tickets.pending, inProgress: d.tickets.inProgress, today: d.tickets.today, urgent: d.tickets.urgent, pendingReview: d.tickets.pendingReview || 0, completed: d.tickets.completed, closed: d.tickets.closed || 0, reopened: d.tickets.reopened || 0, active: d.tickets.active || 0, month: d.tickets.month || 0, assigned: d.tickets.assigned || 0 };
    deviceStats.value = d.devices;
    performance.value = d.performance || { avgResolveHours: 0, completionRate: 0 };
    recentTickets.value = recentRes.data;
    trendData.value = trendRes.data;
    typeData.value = typesRes.data;
    techStats.value = techRes.data || [];
  } finally { loading.value = false; }
  timer = setInterval(() => { currentTime.value = dayjs().format('HH:mm:ss'); }, 1000);
});

onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<style scoped>
.dashboard { padding: 0; }
.welcome-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.welcome-title { margin: 0; color: #1a1a2e; font-size: 24px; }
.welcome-sub { margin: 4px 0 0; color: #8c8c8c; font-size: 14px; }
.welcome-right { display: flex; align-items: center; gap: 12px; }
.perf-badges { display: flex; gap: 8px; }

.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 16px; }
.stats-row-secondary { grid-template-columns: repeat(5, 1fr); }

.stat-card { background: #fff; border-radius: 16px; padding: 24px; display: flex; align-items: center; gap: 16px; cursor: pointer; transition: all 0.3s; position: relative; overflow: hidden; border: 1px solid #f0f0f0; }
.stat-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08); }
.stat-icon { width: 56px; height: 56px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-card-active .stat-icon { background: linear-gradient(135deg, #e6f7ff, #91d5ff); color: #1890ff; }
.stat-card-pending .stat-icon { background: linear-gradient(135deg, #fff7e6, #ffe7ba); color: #fa8c16; }
.stat-card-progress .stat-icon { background: linear-gradient(135deg, #e6fffb, #87e8de); color: #13c2c2; }
.stat-card-review .stat-icon { background: linear-gradient(135deg, #f9f0ff, #efdbff); color: #722ed1; }
.stat-value { font-size: 32px; font-weight: 700; color: #1a1a2e; line-height: 1; }
.stat-label { font-size: 13px; color: #8c8c8c; margin-top: 4px; }

.stat-card-mini { background: #fff; border-radius: 12px; padding: 16px; display: flex; align-items: center; gap: 12px; cursor: pointer; transition: all 0.3s; border: 1px solid #f0f0f0; position: relative; }
.stat-card-mini:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
.stat-mini-icon { width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-mini-urgent { background: #fff1f0; color: #f5222d; }
.stat-mini-reopened { background: #fff7e6; color: #fa8c16; }
.stat-mini-today { background: #e6f7ff; color: #1890ff; }
.stat-mini-month { background: #f6ffed; color: #52c41a; }
.stat-mini-device { background: #f9f0ff; color: #722ed1; }
.stat-mini-value { font-size: 20px; font-weight: 700; color: #1a1a2e; line-height: 1; }
.stat-mini-label { font-size: 12px; color: #8c8c8c; margin-top: 2px; }

.stat-pulse { position: absolute; top: 12px; right: 12px; width: 8px; height: 8px; border-radius: 50%; background: #faad14; animation: pulse 2s infinite; }
.stat-pulse-red { background: #f5222d; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(250,173,20,0.4); } 70% { box-shadow: 0 0 0 10px rgba(250,173,20,0); } 100% { box-shadow: 0 0 0 0 rgba(250,173,20,0); } }

.charts-row { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 16px; }
.chart-card { background: #fff; border-radius: 16px; padding: 20px; border: 1px solid #f0f0f0; }
.chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.chart-header h3 { margin: 0; font-size: 15px; font-weight: 600; color: #1a1a2e; }

.device-summary { display: flex; align-items: center; gap: 12px; font-size: 13px; color: #8c8c8c; margin-top: 8px; justify-content: center; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-left: 8px; }
.dot-green { background: #67c23a; }
.dot-yellow { background: #faad14; }
.dot-red { background: #f56c6c; }
.dot-gray { background: #909399; }

.tech-stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.tech-stat-card { display: flex; align-items: center; gap: 12px; padding: 12px; background: #fafafa; border-radius: 12px; }
.tech-avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #1890ff, #36cfc9); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; flex-shrink: 0; }
.tech-name { font-size: 14px; font-weight: 600; color: #1a1a2e; }
.tech-counts { display: flex; gap: 4px; margin-top: 4px; }

.card-header-flex { display: flex; justify-content: space-between; align-items: center; }
.card-header-title { font-weight: 600; display: flex; align-items: center; }

:deep(.urgent-row) { background: #fff9f0 !important; }
</style>
