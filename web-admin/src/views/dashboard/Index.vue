<template>
  <div class="dashboard">
    <!-- Welcome header -->
    <div class="welcome-bar">
      <div>
        <h2 class="welcome-title">运维数据看板</h2>
        <p class="welcome-sub">天网视频监控设备维护工单管理系统</p>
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

    <!-- Today summary strip -->
    <div class="today-strip">
      <div class="today-item">
        <span class="today-label">今日新增</span>
        <span class="today-value today-created">{{ todaySummary.created }}</span>
      </div>
      <div class="today-divider"></div>
      <div class="today-item">
        <span class="today-label">今日关闭</span>
        <span class="today-value today-closed">{{ todaySummary.closed }}</span>
      </div>
      <div class="today-divider"></div>
      <div class="today-item">
        <span class="today-label">净增</span>
        <span class="today-value" :class="todaySummary.net > 0 ? 'today-net-pos' : 'today-net-neg'">
          {{ todaySummary.net > 0 ? '+' : '' }}{{ todaySummary.net }}
        </span>
      </div>
      <div class="today-divider"></div>
      <div class="today-item">
        <span class="today-label">处理中</span>
        <span class="today-value today-progress">{{ todaySummary.inProgress }}</span>
      </div>
    </div>

    <!-- 今日建设步骤完成 -->
    <div class="steps-strip" v-if="todaySteps.total > 0">
      <div class="steps-title">🏗️ 今日建设进度</div>
      <div class="steps-items">
        <div class="step-item">
          <div class="step-dot step-dot-1"></div>
          <span class="step-label">基础</span>
          <span class="step-count">{{ todaySteps.step1 }}</span>
        </div>
        <div class="step-arrow">→</div>
        <div class="step-item">
          <div class="step-dot step-dot-2"></div>
          <span class="step-label">放线</span>
          <span class="step-count">{{ todaySteps.step2 }}</span>
        </div>
        <div class="step-arrow">→</div>
        <div class="step-item">
          <div class="step-dot step-dot-3"></div>
          <span class="step-label">立杆</span>
          <span class="step-count">{{ todaySteps.step3 }}</span>
        </div>
        <div class="step-arrow">→</div>
        <div class="step-item">
          <div class="step-dot step-dot-4"></div>
          <span class="step-label">安装调试</span>
          <span class="step-count">{{ todaySteps.step4 }}</span>
        </div>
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
          <div class="stat-mini-label">设备在线率 ({{ deviceStats.online }}/{{ deviceStats.total }})</div>
        </div>
      </div>
    </div>

    <!-- Charts row 1: Trend + Type + Priority -->
    <div class="charts-row">
      <div class="chart-card chart-card-wide">
        <div class="chart-header">
          <h3>📈 工单趋势</h3>
          <el-radio-group v-model="trendDays" size="small" @change="loadTrend">
            <el-radio-button :value="7">7天</el-radio-button>
            <el-radio-button :value="14">14天</el-radio-button>
            <el-radio-button :value="30">30天</el-radio-button>
          </el-radio-group>
        </div>
        <v-chart :option="trendChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header"><h3>🏷️ 工单类型</h3></div>
        <v-chart :option="typeChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header"><h3>⚡ 优先级分布</h3></div>
        <v-chart :option="priorityChartOption" style="height: 300px;" autoresize />
      </div>
    </div>

    <!-- Charts row 2: Device + Region + Aging -->
    <div class="charts-row charts-row-4" style="margin-top: 16px;">
      <div class="chart-card">
        <div class="chart-header"><h3>🖥️ 设备状态</h3></div>
        <v-chart :option="deviceChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header"><h3>📍 区域分布</h3></div>
        <v-chart :option="regionChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header"><h3>📊 项目在线率</h3></div>
        <v-chart :option="projectChartOption" style="height: 300px;" autoresize />
      </div>
      <div class="chart-card">
        <div class="chart-header">
          <h3>⏱️ 工单时效</h3>
          <el-tag type="danger" size="small" v-if="agingData.overdueCount > 0">
            {{ agingData.overdueCount }} 超时
          </el-tag>
        </div>
        <v-chart :option="agingChartOption" style="height: 300px;" autoresize />
      </div>
    </div>

    <!-- 各项目在线率 -->
    <el-card class="card-container" style="margin-top: 16px" v-if="projectRates.length > 0">
      <template #header>
        <div class="card-header-flex">
          <span class="card-header-title">📊 各项目在线率</span>
        </div>
      </template>
      <el-table :data="projectRates" style="width: 100%" size="default">
        <el-table-column label="项目" prop="name" min-width="120" />
        <el-table-column label="在线" width="80">
          <template #default="{ row }"><span style="color:#52c41a;font-weight:600">{{ row.online }}</span></template>
        </el-table-column>
        <el-table-column label="故障" width="80">
          <template #default="{ row }"><span :style="{color: row.fault > 0 ? '#ff4d4f' : '#8c8c8c'}">{{ row.fault }}</span></template>
        </el-table-column>
        <el-table-column label="总数" prop="total" width="80" />
        <el-table-column label="在线率" width="180">
          <template #default="{ row }">
            <el-tooltip placement="top" :content="'在线 ' + row.online + ' 台 / 总计 ' + row.total + ' 台'">
              <div><el-progress :percentage="row.onlineRate" :color="getProgressColor(row.onlineRate)" :stroke-width="16" :text-inside="true" /></div>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Technician ranking -->
    <el-card class="card-container" style="margin-top: 16px" v-if="techRanking.length > 0">
      <template #header>
        <div class="card-header-flex">
          <span class="card-header-title">
            <el-icon style="margin-right: 6px"><User /></el-icon>技术员工作量排行
          </span>
          <el-tag type="info" size="small">共 {{ techRanking.length }} 人</el-tag>
        </div>
      </template>
      <div class="tech-ranking">
        <div class="tech-rank-card" v-for="(tech, idx) in techRanking" :key="tech.id">
          <div class="tech-rank-num" :class="'rank-' + (idx + 1)">{{ idx + 1 }}</div>
          <div class="tech-avatar">{{ tech.realName?.charAt(0) || '?' }}</div>
          <div class="tech-detail">
            <div class="tech-name-row">
              <span class="tech-name">{{ tech.realName }}</span>
              <el-tag size="small" :type="tech.completionRate >= 50 ? 'success' : tech.completionRate >= 20 ? '' : 'warning'">
                完成率 {{ tech.completionRate }}%
              </el-tag>
            </div>
            <div class="tech-bar-container">
              <div class="tech-bar">
                <div class="tech-bar-assigned" :style="{ width: barWidth(tech, 'assigned') }"></div>
                <div class="tech-bar-progress" :style="{ width: barWidth(tech, 'progress') }"></div>
                <div class="tech-bar-closed" :style="{ width: barWidth(tech, 'closed') }"></div>
              </div>
            </div>
            <div class="tech-counts">
              <span class="count-item count-assigned">📋 {{ tech.assigned }} 已指派</span>
              <span class="count-item count-progress">🔧 {{ tech.inProgress }} 处理中</span>
              <span class="count-item count-closed">✅ {{ tech.closed }} 已完成</span>
              <span class="count-item count-total">📊 共 {{ tech.total }}</span>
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
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="typeTagType(row.type)" size="small" effect="plain">{{ typeText(row.type) }}</el-tag>
          </template>
        </el-table-column>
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
import { LineChart, PieChart, BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import dayjs from 'dayjs';

use([CanvasRenderer, LineChart, PieChart, BarChart, GridComponent, TooltipComponent, LegendComponent]);

const loading = ref(false);
const stats = ref<any>({ pending: 0, inProgress: 0, today: 0, urgent: 0, pendingReview: 0, completed: 0, closed: 0, reopened: 0, active: 0, month: 0, assigned: 0 });
const deviceStats = ref<any>({ total: 0, online: 0, offline: 0, fault: 0, maintenance: 0, onlineRate: 0 });
const performance = ref<any>({ avgResolveHours: 0, completionRate: 0 });
const recentTickets = ref<any[]>([]);
const techStats = ref<any[]>([]);
const projectRates = ref<any[]>([]);
const techRanking = ref<any[]>([]);
const trendData = ref<any[]>([]);
const typeData = ref<any[]>([]);
const priorityData = ref<any[]>([]);
const regionData = ref<any[]>([]);
const agingData = ref<any>({ buckets: [], avgHours: 0, overdueCount: 0, totalActive: 0 });
const projectData = ref<any[]>([]);
const todaySummary = ref<any>({ created: 0, closed: 0, inProgress: 0, net: 0 });
const todaySteps = ref<any>({ step1: 0, step2: 0, step3: 0, step4: 0, total: 0 });
const trendDays = ref(7);
const currentTime = ref(dayjs().format('HH:mm:ss'));

let timer: any = null;

const statusMap: Record<string, any> = {
  PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' },
  IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' },
  CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' },
  COMPLETED: { text: '已完成', type: 'success' },
};
const priorityMap: Record<string, any> = {
  LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' },
  HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' },
};
const typeMap: Record<string, string> = {
  FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
  INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
};
const typeTagColors: Record<string, string> = {
  FAULT_REPAIR: 'danger', REGULAR_MAINT: 'success', EMERGENCY: 'danger',
  INSPECTION: 'info', UPGRADE: 'warning', NEW_BUILD: '', OTHER: 'info',
};
const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';
const typeText = (t: string) => typeMap[t] || t;
const typeTagType = (t: string) => typeTagColors[t] || '';

function tableRowClass({ row }: any) {
  return row.priority === 'URGENT' ? 'urgent-row' : '';
}

function barWidth(tech: any, kind: string) {
  if (tech.total === 0) return '0%';
  const v = kind === 'assigned' ? tech.assigned : kind === 'progress' ? tech.inProgress : tech.closed;
  return Math.round(v / tech.total * 100) + '%';
}

// ========== Charts ==========
const COLORS = ['#1890ff', '#36cfc9', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#bfbfbf'];

const trendChartOption = computed(() => ({
  tooltip: { trigger: 'axis', backgroundColor: 'rgba(26,26,46,0.9)', borderColor: '#1890ff', textStyle: { color: '#fff', fontSize: 12 } },
  legend: { data: ['新建', '完成'], textStyle: { color: '#8c8c8c' }, top: 0 },
  grid: { left: 40, right: 20, bottom: 30, top: 40 },
  xAxis: { type: 'category', data: trendData.value.map(d => d.date.slice(5)), axisLine: { lineStyle: { color: '#e8e8e8' } }, axisLabel: { color: '#8c8c8c', fontSize: 11 } },
  yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f0f0f0' } }, axisLabel: { color: '#8c8c8c' } },
  series: [
    { name: '新建', type: 'line', data: trendData.value.map(d => d.created), smooth: true, symbol: 'circle', symbolSize: 6, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(24,144,255,0.3)' }, { offset: 1, color: 'rgba(24,144,255,0.02)' }] } }, itemStyle: { color: '#1890ff' }, lineStyle: { width: 2.5 } },
    { name: '完成', type: 'line', data: trendData.value.map(d => d.completed), smooth: true, symbol: 'circle', symbolSize: 6, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(103,194,58,0.3)' }, { offset: 1, color: 'rgba(103,194,58,0.02)' }] } }, itemStyle: { color: '#67c23a' }, lineStyle: { width: 2.5 } },
  ],
}));

const typeChartOption = computed(() => ({
  tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(26,26,46,0.9)', borderColor: '#1890ff', textStyle: { color: '#fff' } },
  color: COLORS,
  series: [{ type: 'pie', radius: ['45%', '72%'], center: ['50%', '52%'], avoidLabelOverlap: true, label: { show: true, fontSize: 11, color: '#595959' }, labelLine: { lineStyle: { color: '#e8e8e8' } }, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data: typeData.value }],
}));

const priorityChartOption = computed(() => {
  const d = priorityData.value;
  const colorMap: Record<string, string> = { '低': '#8c8c8c', '普通': '#1890ff', '高': '#faad14', '紧急': '#f5222d' };
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(26,26,46,0.9)', textStyle: { color: '#fff' } },
    series: [{
      type: 'pie', radius: ['45%', '72%'], center: ['50%', '52%'],
      label: { show: true, fontSize: 11, color: '#595959' },
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      data: d.map((item: any) => ({ name: item.name, value: item.value, itemStyle: { color: colorMap[item.name] || '#1890ff' } })),
    }],
  };
});

const deviceChartOption = computed(() => {
  const d = deviceStats.value;
  const items = [
    { name: '在线', value: d.online, color: '#67c23a' },
    { name: '待新建', value: d.offline, color: '#909399' },
    { name: '故障', value: d.fault, color: '#f56c6c' },
  ];
  if (d.maintenance > 0) items.push({ name: '维护中', value: d.maintenance, color: '#faad14' });
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(26,26,46,0.9)', textStyle: { color: '#fff' } },
    series: [{ type: 'pie', radius: ['45%', '72%'], center: ['50%', '52%'], label: { show: true, fontSize: 11, color: '#595959' }, itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data: items }],
  };
});

const regionChartOption = computed(() => {
  const d = regionData.value;
  const colors = ['#1890ff', '#36cfc9', '#52c41a', '#faad14', '#722ed1'];
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: 'rgba(26,26,46,0.9)', textStyle: { color: '#fff' } },
    series: [{
      type: 'pie', radius: ['45%', '72%'], center: ['50%', '52%'],
      label: { show: true, fontSize: 11, color: '#595959', formatter: '{b}\n{c}台' },
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      data: d.map((item: any, i: number) => ({ name: item.name, value: item.value, itemStyle: { color: colors[i % colors.length] } })),
    }],
  };
});

const projectChartOption = computed(() => {
  const d = projectData.value;
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(26,26,46,0.9)', textStyle: { color: '#fff' } },
    grid: { left: 80, right: 40, bottom: 20, top: 10 },
    xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%', color: '#8c8c8c' }, splitLine: { lineStyle: { color: '#f0f0f0' } } },
    yAxis: { type: 'category', data: d.map((p: any) => p.name), axisLabel: { color: '#595959', fontSize: 12 } },
    series: [
      {
        type: 'bar', data: d.map((p: any) => ({
          value: p.onlineRate,
          itemStyle: { color: p.onlineRate >= 90 ? '#52c41a' : p.onlineRate >= 70 ? '#faad14' : '#ff4d4f', borderRadius: [0, 4, 4, 0] },
        })),
        barWidth: '50%',
        label: { show: true, position: 'right', formatter: (p: any) => p.value + '%', fontSize: 12, color: '#595959' },
      },
      {
        type: 'bar', data: d.map(() => 100),
        barWidth: '50%', barGap: '-100%',
        itemStyle: { color: '#f0f0f0', borderRadius: [0, 4, 4, 0] },
        silent: true,
      },
    ],
  };
});

const agingChartOption = computed(() => {
  const d = agingData.value;
  return {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(26,26,46,0.9)', textStyle: { color: '#fff' } },
    grid: { left: 50, right: 20, bottom: 40, top: 20 },
    xAxis: { type: 'category', data: d.buckets.map((b: any) => b.label), axisLabel: { color: '#8c8c8c', fontSize: 10, rotate: 15 }, axisLine: { lineStyle: { color: '#e8e8e8' } } },
    yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f0f0f0' } }, axisLabel: { color: '#8c8c8c' } },
    series: [{
      type: 'bar', data: d.buckets.map((b: any, i: number) => ({
        value: b.value,
        itemStyle: { color: i < 3 ? '#52c41a' : i < 4 ? '#faad14' : '#ff4d4f', borderRadius: [4, 4, 0, 0] },
      })),
      barWidth: '60%',
    }],
  };
});

async function loadTrend() {
  const res = await dashboardApi.trend(trendDays.value);
  trendData.value = res.data;
}

onMounted(async () => {
  loading.value = true;
  try {
    const [statsRes, recentRes, trendRes, typesRes, techRes, regionsRes, prioritiesRes, agingRes, rankingRes, todayRes, stepsRes, projectRes] = await Promise.all([
      dashboardApi.stats(),
      dashboardApi.recentTickets(10),
      dashboardApi.trend(7),
      dashboardApi.types(),
      dashboardApi.technicianStats().catch(() => ({ data: [] })),
      dashboardApi.regions().catch(() => ({ data: [] })),
      dashboardApi.priorities().catch(() => ({ data: [] })),
      dashboardApi.aging().catch(() => ({ data: { buckets: [], avgHours: 0, overdueCount: 0, totalActive: 0 } })),
      dashboardApi.technicianRanking().catch(() => ({ data: [] })),
      dashboardApi.today().catch(() => ({ data: { created: 0, closed: 0, inProgress: 0, net: 0 } })),
      dashboardApi.todaySteps().catch(() => ({ data: { step1: 0, step2: 0, step3: 0, step4: 0, total: 0 } })),
      dashboardApi.projectStats().catch(() => ({ data: [] })),
    ]);
    const d = statsRes.data;
    stats.value = d.tickets;
    deviceStats.value = d.devices;
    performance.value = d.performance || { avgResolveHours: 0, completionRate: 0 };
    recentTickets.value = recentRes.data;
    trendData.value = trendRes.data;
    typeData.value = typesRes.data;
    techStats.value = techRes.data || [];
    regionData.value = regionsRes.data || [];
    priorityData.value = prioritiesRes.data || d.priorityDistribution || [];
    agingData.value = agingRes.data;
    projectData.value = projectRes.data || [];
    techRanking.value = rankingRes.data || [];
    todaySummary.value = todayRes.data;
    todaySteps.value = stepsRes.data || { step1: 0, step2: 0, step3: 0, step4: 0, total: 0 };
  } finally { loading.value = false; }
  timer = setInterval(() => { currentTime.value = dayjs().format('HH:mm:ss'); }, 1000);
});

onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<style scoped>
.dashboard { padding: 0; }
.welcome-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.welcome-title { margin: 0; color: #1a1a2e; font-size: 24px; }
.welcome-sub { margin: 4px 0 0; color: #8c8c8c; font-size: 14px; }
.welcome-right { display: flex; align-items: center; gap: 12px; }
.perf-badges { display: flex; gap: 8px; }

/* Today strip */
.today-strip { display: flex; align-items: center; background: linear-gradient(135deg, #1a1a2e, #16213e); border-radius: 14px; padding: 16px 24px; margin-bottom: 16px; gap: 0; }
.today-item { flex: 1; text-align: center; }
.today-label { display: block; font-size: 12px; color: rgba(255,255,255,0.6); margin-bottom: 4px; }
.today-value { font-size: 28px; font-weight: 700; }
.today-created { color: #36cfc9; }
.today-closed { color: #67c23a; }
.today-net-pos { color: #ff4d4f; }
.today-net-neg { color: #67c23a; }
.today-progress { color: #faad14; }
.today-divider { width: 1px; height: 36px; background: rgba(255,255,255,0.15); }

/* Stats */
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

/* Charts */
.charts-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.chart-card { background: #fff; border-radius: 16px; padding: 20px; border: 1px solid #f0f0f0; }
.chart-card-wide { grid-column: span 1; }
.chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.chart-header h3 { margin: 0; font-size: 15px; font-weight: 600; color: #1a1a2e; }

/* Tech ranking */
.tech-ranking { display: flex; flex-direction: column; gap: 12px; }
.tech-rank-card { display: flex; align-items: center; gap: 12px; padding: 14px; background: #fafafa; border-radius: 12px; transition: background 0.2s; }
.tech-rank-card:hover { background: #f0f5ff; }
.tech-rank-num { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; flex-shrink: 0; background: #f0f0f0; color: #8c8c8c; }
.rank-1 { background: linear-gradient(135deg, #faad14, #ffc53d); color: #fff; }
.rank-2 { background: linear-gradient(135deg, #8c8c8c, #bfbfbf); color: #fff; }
.rank-3 { background: linear-gradient(135deg, #d48806, #fa8c16); color: #fff; }
.tech-avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #1890ff, #36cfc9); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; flex-shrink: 0; }
.tech-detail { flex: 1; min-width: 0; }
.tech-name-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.tech-name { font-size: 14px; font-weight: 600; color: #1a1a2e; }
.tech-bar-container { margin-bottom: 6px; }
.tech-bar { height: 8px; background: #f0f0f0; border-radius: 4px; display: flex; overflow: hidden; }
.tech-bar-assigned { background: #1890ff; height: 100%; }
.tech-bar-progress { background: #faad14; height: 100%; }
.tech-bar-closed { background: #67c23a; height: 100%; }
.tech-counts { display: flex; gap: 12px; font-size: 12px; color: #8c8c8c; flex-wrap: wrap; }
.count-item { white-space: nowrap; }

.card-header-flex { display: flex; justify-content: space-between; align-items: center; }
.charts-row-4 { grid-template-columns: repeat(4, 1fr); }
.card-header-title { font-weight: 600; display: flex; align-items: center; }
:deep(.urgent-row) { background: #fff9f0 !important; }
</style>
