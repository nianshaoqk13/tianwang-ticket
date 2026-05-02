<template>
  <div class="dashboard">
    <!-- Header -->
    <div class="header">
      <div class="header-left">
        <h1>运维数据看板</h1>
        <p>天网视频监控设备维护工单管理系统</p>
      </div>
      <div class="header-right">
        <div class="perf-tags">
          <span class="perf-tag">完成率 <b>{{ performance.completionRate }}%</b></span>
          <span class="perf-tag">平均解决 <b>{{ performance.avgResolveHours }}h</b></span>
        </div>
        <div class="clock">{{ currentTime }}</div>
      </div>
    </div>

    <!-- Today summary -->
    <div class="summary-bar">
      <div class="summary-item">
        <span class="summary-num created">{{ todaySummary.created }}</span>
        <span class="summary-label">今日新增</span>
      </div>
      <div class="summary-divider"></div>
      <div class="summary-item">
        <span class="summary-num closed">{{ todaySummary.closed }}</span>
        <span class="summary-label">今日关闭</span>
      </div>
      <div class="summary-divider"></div>
      <div class="summary-item">
        <span class="summary-num" :class="todaySummary.net > 0 ? 'warn' : 'ok'">{{ todaySummary.net > 0 ? '+' : '' }}{{ todaySummary.net }}</span>
        <span class="summary-label">净增</span>
      </div>
      <div class="summary-divider"></div>
      <div class="summary-item">
        <span class="summary-num progress">{{ todaySummary.inProgress }}</span>
        <span class="summary-label">处理中</span>
      </div>
    </div>

    <!-- 建设进度 -->
    <div class="steps-bar">
      <div class="steps-header">
        <span class="steps-title">🏗️ 建设进度</span>
        <span class="steps-sub">今日 / 累计</span>
      </div>
      <div class="steps-items">
        <div class="step-chip" v-for="(s, i) in stepsList" :key="i">
          <span class="step-dot" :style="{ background: s.color }"></span>
          {{ s.label }} <b>{{ s.today }}</b> <span class="step-total">/ {{ s.total }}</span>
        </div>
      </div>
    </div>

    <!-- Stat cards -->
    <div class="stats-grid">
      <div class="stat-card" v-for="s in statCards" :key="s.key" :class="'stat-' + s.key" @click="s.route && $router.push(s.route)">
        <div class="stat-icon" :style="{ background: s.bg, color: s.color }">
          <el-icon :size="22"><component :is="s.icon" /></el-icon>
        </div>
        <div class="stat-body">
          <div class="stat-num">{{ s.value }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
        <div class="stat-pulse" v-if="s.pulse"></div>
      </div>
    </div>

    <!-- Charts -->
    <div class="charts-grid">
      <div class="chart-card chart-wide">
        <div class="chart-head">
          <span>📈 工单趋势</span>
          <el-radio-group v-model="trendDays" size="small" @change="loadTrend">
            <el-radio-button :value="7">7天</el-radio-button>
            <el-radio-button :value="14">14天</el-radio-button>
            <el-radio-button :value="30">30天</el-radio-button>
          </el-radio-group>
        </div>
        <v-chart :option="trendOpt" style="height: 280px" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-head"><span>🏷️ 工单类型</span></div>
        <v-chart :option="typeOpt" style="height: 280px" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-head"><span>⚡ 优先级</span></div>
        <v-chart :option="priorityOpt" style="height: 280px" autoresize />
      </div>
    </div>

    <div class="charts-grid charts-grid-4">
      <div class="chart-card">
        <div class="chart-head"><span>🖥️ 设备状态</span></div>
        <v-chart :option="deviceOpt" style="height: 280px" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-head"><span>📍 区域分布</span></div>
        <v-chart :option="regionOpt" style="height: 280px" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-head"><span>📊 项目在线率</span></div>
        <v-chart :option="projectOpt" style="height: 280px" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-head">
          <span>⏱️ 工单时效</span>
          <el-tag type="danger" size="small" v-if="agingData.overdueCount > 0">{{ agingData.overdueCount }} 超时</el-tag>
        </div>
        <v-chart :option="agingOpt" style="height: 280px" autoresize />
      </div>
    </div>

    <!-- 各项目在线率 -->
    <el-card class="section-card" shadow="never" v-if="projectRates.length > 0">
      <template #header>
        <div class="section-head"><span>📊 各项目在线率</span></div>
      </template>
      <el-table :data="projectRates" size="default" stripe>
        <el-table-column label="项目" prop="name" min-width="120" />
        <el-table-column label="在线" width="70">
          <template #default="{ row }"><span class="text-ok">{{ row.online }}</span></template>
        </el-table-column>
        <el-table-column label="故障" width="70">
          <template #default="{ row }"><span :class="row.fault > 0 ? 'text-err' : 'text-dim'">{{ row.fault }}</span></template>
        </el-table-column>
        <el-table-column label="总数" prop="total" width="70" />
        <el-table-column label="在线率" width="160">
          <template #default="{ row }">
            <el-tooltip :content="'在线 ' + row.online + ' / 总计 ' + row.total">
              <el-progress :percentage="row.onlineRate" :color="rateColor(row.onlineRate)" :stroke-width="14" :text-inside="true" />
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 技术员排行 -->
    <el-card class="section-card" shadow="never" v-if="techRanking.length > 0">
      <template #header>
        <div class="section-head"><span><el-icon style="margin-right:6px"><User /></el-icon>技术员工作量排行</span><el-tag type="info" size="small">共 {{ techRanking.length }} 人</el-tag></div>
      </template>
      <div class="tech-list">
        <div class="tech-row" v-for="(t, i) in techRanking" :key="t.id">
          <div class="rank-badge" :class="'rank-' + (i+1)">{{ i + 1 }}</div>
          <div class="tech-avatar">{{ t.realName?.charAt(0) || '?' }}</div>
          <div class="tech-info">
            <div class="tech-name-line">
              <span class="tech-name">{{ t.realName }}</span>
              <el-tag size="small" :type="t.completionRate >= 50 ? 'success' : t.completionRate >= 20 ? '' : 'warning'">完成率 {{ t.completionRate }}%</el-tag>
            </div>
            <div class="bar-wrap">
              <div class="bar">
                <div class="bar-seg bar-assigned" :style="{ width: pct(t, 'assigned') }"></div>
                <div class="bar-seg bar-progress" :style="{ width: pct(t, 'progress') }"></div>
                <div class="bar-seg bar-closed" :style="{ width: pct(t, 'closed') }"></div>
              </div>
            </div>
            <div class="tech-counts">
              <span>📋 {{ t.assigned }} 已指派</span>
              <span>🔧 {{ t.inProgress }} 处理中</span>
              <span>✅ {{ t.closed }} 已完成</span>
              <span class="count-total">共 {{ t.total }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 最近工单 -->
    <el-card class="section-card" shadow="never">
      <template #header>
        <div class="section-head"><span>最近工单</span><el-button text type="primary" @click="$router.push('/tickets/list')">查看全部 →</el-button></div>
      </template>
      <el-table :data="recentTickets" size="small" v-loading="loading" :row-class-name="rowClass" empty-text="暂无工单数据" stripe>
        <el-table-column label="工单号" prop="ticketNo" width="140">
          <template #default="{ row }"><el-link type="primary" @click="$router.push('/tickets/' + row.id)">{{ row.ticketNo }}</el-link></template>
        </el-table-column>
        <el-table-column label="标题" prop="title" show-overflow-tooltip />
        <el-table-column label="类型" width="100">
          <template #default="{ row }"><el-tag :type="typeTag(row.type)" size="small" effect="plain">{{ typeLabel(row.type) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><el-tag :type="statusTag(row.status)" size="small" effect="dark">{{ statusLabel(row.status) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="优先级" width="80">
          <template #default="{ row }"><el-tag :type="prioTag(row.priority)" size="small" effect="plain">{{ prioLabel(row.priority) }}</el-tag></template>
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
import { LineChart, PieChart, BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import dayjs from 'dayjs';
import { Tickets, Clock, Refresh, CircleCheck, Warning, RefreshLeft, Calendar, DataLine, Monitor, User } from '@element-plus/icons-vue';

use([CanvasRenderer, LineChart, PieChart, BarChart, GridComponent, TooltipComponent, LegendComponent]);

const loading = ref(false);
const stats = ref<any>({ pending: 0, inProgress: 0, today: 0, urgent: 0, pendingReview: 0, completed: 0, closed: 0, reopened: 0, active: 0, month: 0, assigned: 0 });
const deviceStats = ref<any>({ total: 0, online: 0, offline: 0, fault: 0, maintenance: 0, onlineRate: 0 });
const performance = ref<any>({ avgResolveHours: 0, completionRate: 0 });
const recentTickets = ref<any[]>([]);
const techRanking = ref<any[]>([]);
const trendData = ref<any[]>([]);
const typeData = ref<any[]>([]);
const priorityData = ref<any[]>([]);
const regionData = ref<any[]>([]);
const agingData = ref<any>({ buckets: [], avgHours: 0, overdueCount: 0, totalActive: 0 });
const projectData = ref<any[]>([]);
const projectRates = ref<any[]>([]);
const todaySummary = ref<any>({ created: 0, closed: 0, inProgress: 0, net: 0 });
const todaySteps = ref<any>({ step1: 0, step2: 0, step3: 0, step4: 0, total: 0, totalStep1: 0, totalStep2: 0, totalStep3: 0, totalStep4: 0, grandTotal: 0 });
const trendDays = ref(7);
const currentTime = ref(dayjs().format('HH:mm:ss'));
let timer: any = null;

const statusMap: Record<string, any> = {
  PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' },
  IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' },
  CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' }, COMPLETED: { text: '已完成', type: 'success' },
};
const prioMap: Record<string, any> = { LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' }, HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' } };
const typeMap: Record<string, string> = { FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修', INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他' };
const typeColors: Record<string, string> = { FAULT_REPAIR: 'danger', REGULAR_MAINT: 'success', EMERGENCY: 'danger', INSPECTION: 'info', UPGRADE: 'warning', NEW_BUILD: '', OTHER: 'info' };

const statusLabel = (s: string) => statusMap[s]?.text || s;
const statusTag = (s: string) => statusMap[s]?.type || '';
const prioLabel = (p: string) => prioMap[p]?.text || p;
const prioTag = (p: string) => prioMap[p]?.type || '';
const typeLabel = (t: string) => typeMap[t] || t;
const typeTag = (t: string) => typeColors[t] || '';
const rowClass = ({ row }: any) => row.priority === 'URGENT' ? 'urgent-row' : '';
const pct = (t: any, k: string) => t.total === 0 ? '0%' : Math.round((k === 'assigned' ? t.assigned : k === 'progress' ? t.inProgress : t.closed) / t.total * 100) + '%';
const rateColor = (r: number) => r >= 90 ? '#52c41a' : r >= 70 ? '#faad14' : '#ff4d4f';

const stepsList = computed(() => [
  { label: '基础', today: todaySteps.value.step1, total: todaySteps.value.totalStep1 || 0, color: '#1890ff' },
  { label: '放线', today: todaySteps.value.step2, total: todaySteps.value.totalStep2 || 0, color: '#722ed1' },
  { label: '立杆', today: todaySteps.value.step3, total: todaySteps.value.totalStep3 || 0, color: '#13c2c2' },
  { label: '安装调试', today: todaySteps.value.step4, total: todaySteps.value.totalStep4 || 0, color: '#faad14' },
]);

const statCards = computed(() => [
  { key: 'active', label: '活跃工单', value: stats.value.active, icon: Tickets, bg: '#e6f7ff', color: '#1890ff', route: '/tickets/list' },
  { key: 'pending', label: '待处理', value: stats.value.pending, icon: Clock, bg: '#fff7e6', color: '#fa8c16', route: '/tickets/list?status=PENDING', pulse: stats.value.pending > 0 },
  { key: 'progress', label: '处理中', value: stats.value.inProgress, icon: Refresh, bg: '#e6fffb', color: '#13c2c2', route: '/tickets/list?status=IN_PROGRESS' },
  { key: 'review', label: '待审核', value: stats.value.pendingReview, icon: CircleCheck, bg: '#f9f0ff', color: '#722ed1', route: '/tickets/list?status=PENDING_REVIEW' },
  { key: 'urgent', label: '紧急', value: stats.value.urgent, icon: Warning, bg: '#fff1f0', color: '#f5222d', route: '/tickets/list?priority=URGENT', pulse: stats.value.urgent > 0 },
  { key: 'reopened', label: '已重开', value: stats.value.reopened, icon: RefreshLeft, bg: '#fff7e6', color: '#fa8c16', route: '/tickets/list?status=REOPENED' },
  { key: 'today', label: '今日新增', value: stats.value.today, icon: Calendar, bg: '#e6f7ff', color: '#1890ff' },
  { key: 'month', label: '本月新增', value: stats.value.month, icon: DataLine, bg: '#f6ffed', color: '#52c41a' },
  { key: 'device', label: '在线率 ' + deviceStats.value.onlineRate + '%', value: deviceStats.value.online + '/' + deviceStats.value.total, icon: Monitor, bg: '#f9f0ff', color: '#722ed1', route: '/devices' },
]);

const COLORS = ['#1890ff', '#36cfc9', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#bfbfbf'];

const trendOpt = computed(() => ({
  tooltip: { trigger: 'axis', backgroundColor: 'rgba(20,20,40,0.92)', borderColor: 'transparent', textStyle: { color: '#fff', fontSize: 12 } },
  legend: { data: ['新建', '完成'], textStyle: { color: '#8c8c8c' }, top: 0 },
  grid: { left: 40, right: 16, bottom: 28, top: 36 },
  xAxis: { type: 'category', data: trendData.value.map(d => d.date.slice(5)), axisLine: { lineStyle: { color: '#e8e8e8' } }, axisLabel: { color: '#8c8c8c', fontSize: 11 } },
  yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f5f5f5' } }, axisLabel: { color: '#8c8c8c' } },
  series: [
    { name: '新建', type: 'line', data: trendData.value.map(d => d.created), smooth: true, symbol: 'circle', symbolSize: 5, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(24,144,255,0.25)' }, { offset: 1, color: 'rgba(24,144,255,0.01)' }] } }, itemStyle: { color: '#1890ff' }, lineStyle: { width: 2 } },
    { name: '完成', type: 'line', data: trendData.value.map(d => d.completed), smooth: true, symbol: 'circle', symbolSize: 5, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(82,196,26,0.25)' }, { offset: 1, color: 'rgba(82,196,26,0.01)' }] } }, itemStyle: { color: '#52c41a' }, lineStyle: { width: 2 } },
  ],
}));

const pieOpt = (data: any[], extra?: any) => ({
  tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(20,20,40,0.92)', borderColor: 'transparent', textStyle: { color: '#fff' } },
  color: COLORS,
  series: [{ type: 'pie', radius: ['42%', '70%'], center: ['50%', '54%'], avoidLabelOverlap: true, label: { show: true, fontSize: 11, color: '#595959' }, labelLine: { lineStyle: { color: '#e8e8e8' } }, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data, ...extra }],
});

const typeOpt = computed(() => pieOpt(typeData.value));
const priorityOpt = computed(() => {
  const cm: Record<string, string> = { '低': '#8c8c8c', '普通': '#1890ff', '高': '#faad14', '紧急': '#f5222d' };
  return pieOpt(priorityData.value.map((i: any) => ({ ...i, itemStyle: { color: cm[i.name] || '#1890ff' } })));
});
const deviceOpt = computed(() => {
  const d = deviceStats.value;
  const items = [{ name: '在线', value: d.online, color: '#52c41a' }, { name: '待新建', value: d.offline, color: '#909399' }, { name: '故障', value: d.fault, color: '#f56c6c' }];
  if (d.maintenance > 0) items.push({ name: '维护中', value: d.maintenance, color: '#faad14' });
  return pieOpt(items.map(i => ({ ...i, itemStyle: { color: i.color } })));
});
const regionOpt = computed(() => {
  const cs = ['#1890ff', '#36cfc9', '#52c41a', '#faad14', '#722ed1'];
  return pieOpt(regionData.value.map((i: any, idx: number) => ({ ...i, itemStyle: { color: cs[idx % cs.length] } })));
});
const projectOpt = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(20,20,40,0.92)', textStyle: { color: '#fff' } },
  grid: { left: 80, right: 36, bottom: 16, top: 8 },
  xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%', color: '#8c8c8c' }, splitLine: { lineStyle: { color: '#f5f5f5' } } },
  yAxis: { type: 'category', data: projectData.value.map((p: any) => p.name), axisLabel: { color: '#595959', fontSize: 12 } },
  series: [
    { type: 'bar', data: projectData.value.map((p: any) => ({ value: p.onlineRate, itemStyle: { color: p.onlineRate >= 90 ? '#52c41a' : p.onlineRate >= 70 ? '#faad14' : '#ff4d4f', borderRadius: [0, 4, 4, 0] } })), barWidth: '50%', label: { show: true, position: 'right', formatter: '{c}%', fontSize: 12, color: '#595959' } },
    { type: 'bar', data: projectData.value.map(() => 100), barWidth: '50%', barGap: '-100%', itemStyle: { color: '#f5f5f5', borderRadius: [0, 4, 4, 0] }, silent: true },
  ],
}));
const agingOpt = computed(() => ({
  tooltip: { trigger: 'axis', backgroundColor: 'rgba(20,20,40,0.92)', textStyle: { color: '#fff' } },
  grid: { left: 48, right: 16, bottom: 36, top: 16 },
  xAxis: { type: 'category', data: agingData.value.buckets.map((b: any) => b.label), axisLabel: { color: '#8c8c8c', fontSize: 10, rotate: 15 }, axisLine: { lineStyle: { color: '#e8e8e8' } } },
  yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f5f5f5' } }, axisLabel: { color: '#8c8c8c' } },
  series: [{ type: 'bar', data: agingData.value.buckets.map((b: any, i: number) => ({ value: b.value, itemStyle: { color: i < 3 ? '#52c41a' : i < 4 ? '#faad14' : '#ff4d4f', borderRadius: [4, 4, 0, 0] } })), barWidth: '55%' }],
}));

async function loadTrend() { const res = await dashboardApi.trend(trendDays.value); trendData.value = res.data; }

onMounted(async () => {
  loading.value = true;
  try {
    const [sr, rr, tr, tyR, techR, regR, priR, ageR, rankR, todayR, stepsR, projR] = await Promise.all([
      dashboardApi.stats(), dashboardApi.recentTickets(10), dashboardApi.trend(7), dashboardApi.types(),
      dashboardApi.technicianStats().catch(() => ({ data: [] })), dashboardApi.regions().catch(() => ({ data: [] })),
      dashboardApi.priorities().catch(() => ({ data: [] })), dashboardApi.aging().catch(() => ({ data: { buckets: [], avgHours: 0, overdueCount: 0, totalActive: 0 } })),
      dashboardApi.technicianRanking().catch(() => ({ data: [] })), dashboardApi.today().catch(() => ({ data: { created: 0, closed: 0, inProgress: 0, net: 0 } })),
      dashboardApi.todaySteps().catch(() => ({ data: { step1: 0, step2: 0, step3: 0, step4: 0, total: 0, totalStep1: 0, totalStep2: 0, totalStep3: 0, totalStep4: 0, grandTotal: 0 } })),
      dashboardApi.projectStats().catch(() => ({ data: [] })),
    ]);
    const d = sr.data;
    stats.value = d.tickets; deviceStats.value = d.devices; performance.value = d.performance || { avgResolveHours: 0, completionRate: 0 };
    recentTickets.value = rr.data; trendData.value = tr.data; typeData.value = tyR.data;
    regionData.value = regR.data || []; priorityData.value = priR.data || d.priorityDistribution || [];
    agingData.value = ageR.data; projectData.value = projR.data || []; techRanking.value = rankR.data || [];
    todaySummary.value = todayR.data; todaySteps.value = stepsR.data || { step1: 0, step2: 0, step3: 0, step4: 0, total: 0, totalStep1: 0, totalStep2: 0, totalStep3: 0, totalStep4: 0, grandTotal: 0 };
  } finally { loading.value = false; }
  timer = setInterval(() => { currentTime.value = dayjs().format('HH:mm:ss'); }, 1000);
});
onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<style scoped>
.dashboard { padding: 0 2px; }

/* Header */
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.header h1 { margin: 0; font-size: 22px; font-weight: 700; color: #1a1a2e; }
.header p { margin: 2px 0 0; color: #8c8c8c; font-size: 13px; }
.header-right { display: flex; align-items: center; gap: 14px; }
.perf-tags { display: flex; gap: 8px; }
.perf-tag { background: #f6ffed; color: #389e0d; padding: 4px 12px; border-radius: 6px; font-size: 13px; border: 1px solid #b7eb8f; }
.perf-tag b { margin-left: 2px; }
.clock { background: #fafafa; padding: 4px 12px; border-radius: 6px; font-size: 13px; color: #595959; font-variant-numeric: tabular-nums; border: 1px solid #f0f0f0; }

/* Summary bar */
.summary-bar { display: flex; align-items: center; background: linear-gradient(135deg, #141432 0%, #1a1a3e 100%); border-radius: 14px; padding: 18px 28px; margin-bottom: 20px; }
.summary-item { flex: 1; text-align: center; }
.summary-num { display: block; font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
.summary-label { font-size: 12px; color: rgba(255,255,255,0.55); margin-top: 2px; }
.summary-num.created { color: #36cfc9; }
.summary-num.closed { color: #52c41a; }
.summary-num.warn { color: #ff7875; }
.summary-num.ok { color: #52c41a; }
.summary-num.progress { color: #faad14; }
.summary-divider { width: 1px; height: 36px; background: rgba(255,255,255,0.1); }

/* Steps bar */
.steps-bar { display: flex; align-items: center; gap: 16px; background: #fafafa; border-radius: 10px; padding: 12px 20px; margin-bottom: 20px; border: 1px solid #f0f0f0; }
.steps-title { font-size: 13px; font-weight: 600; color: #595959; white-space: nowrap; }
.steps-items { display: flex; gap: 12px; flex-wrap: wrap; }
.step-chip { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #595959; background: #fff; padding: 4px 12px; border-radius: 6px; border: 1px solid #f0f0f0; }
.step-dot { width: 8px; height: 8px; border-radius: 50%; }
.step-chip b { color: #1a1a2e; }
.step-total { color: #bfbfbf; font-size: 12px; margin-left: 2px; }
.steps-header { display: flex; align-items: baseline; gap: 10px; }
.steps-sub { font-size: 11px; color: #bfbfbf; }

/* Stats grid */
.stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin-bottom: 20px; }
.stat-card { background: #fff; border-radius: 12px; padding: 18px; display: flex; align-items: center; gap: 14px; cursor: pointer; transition: all 0.2s; border: 1px solid #f0f0f0; position: relative; }
.stat-card:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.stat-icon { width: 42px; height: 42px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-num { font-size: 24px; font-weight: 700; color: #1a1a2e; line-height: 1; font-variant-numeric: tabular-nums; }
.stat-label { font-size: 12px; color: #8c8c8c; margin-top: 3px; }
.stat-pulse { position: absolute; top: 10px; right: 10px; width: 7px; height: 7px; border-radius: 50%; background: #faad14; animation: pulse 2s infinite; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(250,173,20,0.4); } 70% { box-shadow: 0 0 0 8px rgba(250,173,20,0); } 100% { box-shadow: 0 0 0 0 rgba(250,173,20,0); } }

/* Charts */
.charts-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 16px; }
.charts-grid-4 { grid-template-columns: repeat(4, 1fr); }
.chart-card { background: #fff; border-radius: 12px; padding: 16px; border: 1px solid #f0f0f0; }
.chart-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-size: 14px; font-weight: 600; color: #1a1a2e; }

/* Section cards */
.section-card { margin-top: 16px; border-radius: 12px; }
.section-card :deep(.el-card__header) { padding: 14px 20px; border-bottom: 1px solid #f5f5f5; }
.section-head { display: flex; justify-content: space-between; align-items: center; font-weight: 600; }

/* Tech ranking */
.tech-list { display: flex; flex-direction: column; gap: 10px; }
.tech-row { display: flex; align-items: center; gap: 12px; padding: 12px; background: #fafafa; border-radius: 10px; transition: background 0.15s; }
.tech-row:hover { background: #f0f5ff; }
.rank-badge { width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; background: #f0f0f0; color: #8c8c8c; }
.rank-1 { background: linear-gradient(135deg, #faad14, #ffc53d); color: #fff; }
.rank-2 { background: linear-gradient(135deg, #8c8c8c, #bfbfbf); color: #fff; }
.rank-3 { background: linear-gradient(135deg, #d48806, #fa8c16); color: #fff; }
.tech-avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #1890ff, #36cfc9); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; flex-shrink: 0; }
.tech-info { flex: 1; min-width: 0; }
.tech-name-line { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
.tech-name { font-size: 13px; font-weight: 600; color: #1a1a2e; }
.bar-wrap { margin-bottom: 5px; }
.bar { height: 6px; background: #f0f0f0; border-radius: 3px; display: flex; overflow: hidden; }
.bar-seg { height: 100%; }
.bar-assigned { background: #1890ff; }
.bar-progress { background: #faad14; }
.bar-closed { background: #52c41a; }
.tech-counts { display: flex; gap: 12px; font-size: 12px; color: #8c8c8c; flex-wrap: wrap; }
.count-total { font-weight: 600; color: #595959; }

/* Table helpers */
.text-ok { color: #52c41a; font-weight: 600; }
.text-err { color: #ff4d4f; font-weight: 600; }
.text-dim { color: #8c8c8c; }
:deep(.urgent-row) { background: #fffbe6 !important; }
</style>