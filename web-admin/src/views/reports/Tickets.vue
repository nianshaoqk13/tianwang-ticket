<template>
  <div class="report-page">
    <!-- 时间筛选 -->
    <el-card shadow="never" class="filter-card">
      <div class="filter-row">
        <div class="quick-btns">
          <el-button v-for="item in quickRanges" :key="item.value"
            :type="activeRange === item.value && !customMode ? 'primary' : 'default'"
            size="default"
            @click="selectRange(item.value)">
            {{ item.label }}
          </el-button>
          <el-date-picker
            v-model="customDates"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :disabled="!customMode"
            @change="onCustomDateChange"
            style="margin-left: 8px; width: 260px;"
          />
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <el-select v-model="solutionCategory" placeholder="结单原因" clearable style="width: 140px;" @change="fetchReport">
            <el-option label="全部原因" value="all" />
            <el-option label="🔗 链路问题" value="link" />
            <el-option label="⚡ 无电问题" value="power" />
            <el-option label="📹 设备故障" value="device" />
            <el-option label="📋 其他原因" value="other" />
          </el-select>
          <el-button type="success" :icon="Download" @click="exportReport">导出报表</el-button>
        </div>
      </div>
    </el-card>

    <!-- 概览卡片 -->
    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="工单总数" :value="report.total">
            <template #prefix><el-icon color="#409eff"><Document /></el-icon></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="完成率" :value="report.completionRate" suffix="%">
            <template #prefix><el-icon color="#67c23a"><CircleCheck /></el-icon></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="平均处理时长" :value="report.avgProcessHours" suffix="小时">
            <template #prefix><el-icon color="#e6a23c"><Timer /></el-icon></template>
          </el-statistic>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <el-statistic title="查询周期" :value="dateRangeText">
          </el-statistic>
        </el-card>
      </el-col>
    </el-row>

    <!-- 结单原因明细（仅选择原因分类时显示） -->
    <el-card v-if="report.bySolution && report.bySolution.length" header="结单原因明细" style="margin-top: 16px">
      <el-table :data="report.bySolution" size="small" stripe>
        <el-table-column label="处理方案" prop="label" />
        <el-table-column label="数量" prop="value" width="120" />
        <el-table-column label="占比" width="120">
          <template #default="{ row }">{{ report.total > 0 ? Math.round(row.value / report.total * 100) : 0 }}%</template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 图表区 -->
    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="8">
        <el-card header="按状态分布">
          <div ref="statusChartRef" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card header="按优先级分布">
          <div ref="priorityChartRef" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card header="按类型分布">
          <div ref="typeChartRef" style="height: 300px"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 趋势图 -->
    <el-card header="每日趋势" style="margin-top: 16px">
      <div ref="trendChartRef" style="height: 350px"></div>
    </el-card>

    <!-- 数据表格 -->
    <el-card header="分类统计明细" style="margin-top: 16px">
      <el-tabs model-value="status">
        <el-tab-pane label="按状态" name="status">
          <el-table :data="report.byStatus" size="small" stripe>
            <el-table-column label="状态" prop="label" />
            <el-table-column label="数量" prop="value" width="120" />
            <el-table-column label="占比" width="120">
              <template #default="{ row }">{{ report.total > 0 ? Math.round(row.value / report.total * 100) : 0 }}%</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="按优先级" name="priority">
          <el-table :data="report.byPriority" size="small" stripe>
            <el-table-column label="优先级" prop="label" />
            <el-table-column label="数量" prop="value" width="120" />
            <el-table-column label="占比" width="120">
              <template #default="{ row }">{{ report.total > 0 ? Math.round(row.value / report.total * 100) : 0 }}%</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="按类型" name="type">
          <el-table :data="report.byType" size="small" stripe>
            <el-table-column label="类型" prop="label" />
            <el-table-column label="数量" prop="value" width="120" />
            <el-table-column label="占比" width="120">
              <template #default="{ row }">{{ report.total > 0 ? Math.round(row.value / report.total * 100) : 0 }}%</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import { reportApi } from '@/api';
import { Download, Document, CircleCheck, Timer } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import dayjs from 'dayjs';

const quickRanges = [
  { label: '今天', value: 'today' },
  { label: '昨天', value: 'yesterday' },
  { label: '近7天', value: '7days' },
  { label: '近30天', value: '30days' },
  { label: '本月', value: 'thisMonth' },
  { label: '上月', value: 'lastMonth' },
];

const activeRange = ref('7days');
const customMode = ref(false);
const customDates = ref<[string, string] | null>(null);
const loading = ref(false);
const solutionCategory = ref('all');

const report = ref<any>({
  total: 0, completionRate: 0, avgProcessHours: 0,
  byStatus: [], byPriority: [], byType: [], bySolution: [], dailyTrend: [],
  dateRange: {},
});

const statusChartRef = ref();
const priorityChartRef = ref();
const typeChartRef = ref();
const trendChartRef = ref();

let statusChart: echarts.ECharts | null = null;
let priorityChart: echarts.ECharts | null = null;
let typeChart: echarts.ECharts | null = null;
let trendChart: echarts.ECharts | null = null;

const dateRangeText = computed(() => {
  if (!report.value.dateRange?.start) return '-';
  return dayjs(report.value.dateRange.start).format('MM/DD') + ' - ' + dayjs(report.value.dateRange.end).format('MM/DD');
});

function selectRange(val: string) {
  customMode.value = false;
  activeRange.value = val;
  customDates.value = null;
  fetchReport();
}

function onCustomDateChange(val: [string, string] | null) {
  if (val) fetchReport();
}

function getParams() {
  const params: any = {};
  if (customMode.value && customDates.value) {
    params.range = 'custom';
    params.startDate = customDates.value[0];
    params.endDate = customDates.value[1];
  } else {
    params.range = activeRange.value;
  }
  if (solutionCategory.value && solutionCategory.value !== 'all') {
    params.solutionCategory = solutionCategory.value;
  }
  return params;
}

async function fetchReport() {
  loading.value = true;
  try {
    const params = getParams();
    const res = await reportApi.tickets(params);
    report.value = res.data;
    await nextTick();
    renderCharts();
  } finally {
    loading.value = false;
  }
}

function renderCharts() {
  if (!statusChart) statusChart = echarts.init(statusChartRef.value);
  statusChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [{
      type: 'pie', radius: ['40%', '70%'], avoidLabelOverlap: true,
      label: { show: true, formatter: '{b}\n{d}%' },
      data: report.value.byStatus.map((s: any) => ({ name: s.label, value: s.value })),
    }],
  });

  if (!priorityChart) priorityChart = echarts.init(priorityChartRef.value);
  const priorityColors = ['#67c23a', '#409eff', '#e6a23c', '#f56c6c'];
  priorityChart.setOption({
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie', radius: '65%',
      data: report.value.byPriority.map((p: any, i: number) => ({ name: p.label, value: p.value, itemStyle: { color: priorityColors[i] } })),
      label: { formatter: '{b}: {c}' },
    }],
  });

  if (!typeChart) typeChart = echarts.init(typeChartRef.value);
  typeChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 10, right: 10, bottom: 10, top: 10, containLabel: true },
    xAxis: { type: 'category', data: report.value.byType.map((t: any) => t.label), axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: report.value.byType.map((t: any) => t.value), itemStyle: { color: '#409eff', borderRadius: [4, 4, 0, 0] } }],
  });

  if (!trendChart) trendChart = echarts.init(trendChartRef.value);
  const trend = report.value.dailyTrend;
  trendChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['新建工单', '完成工单'] },
    grid: { left: 50, right: 30, bottom: 30, top: 40 },
    xAxis: { type: 'category', data: trend.map((d: any) => dayjs(d.date).format('MM/DD')), boundaryGap: false },
    yAxis: { type: 'value' },
    series: [
      { name: '新建工单', type: 'line', smooth: true, data: trend.map((d: any) => d.total), itemStyle: { color: '#409eff' }, areaStyle: { opacity: 0.15 } },
      { name: '完成工单', type: 'line', smooth: true, data: trend.map((d: any) => d.completed), itemStyle: { color: '#67c23a' }, areaStyle: { opacity: 0.15 } },
    ],
  });
}

async function exportReport() {
  const params = getParams();
  const query = new URLSearchParams(params).toString();
  try {
    const res = await fetch('/api/reports/tickets/export?' + query, { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    if (res.status === 401) { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/login'; return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = '工单报表.csv'; a.click(); URL.revokeObjectURL(url);
  } catch (e) { console.error(e); }
}

watch(customDates, (val) => {
  if (val) {
    customMode.value = true;
    activeRange.value = '';
  }
});

onMounted(() => fetchReport());

window.addEventListener('resize', () => {
  statusChart?.resize();
  priorityChart?.resize();
  typeChart?.resize();
  trendChart?.resize();
});
</script>

<style scoped>
.report-page { padding: 0; }
.filter-card :deep(.el-card__body) { padding: 16px; }
.filter-row { display: flex; justify-content: space-between; align-items: center; }
.quick-btns { display: flex; align-items: center; gap: 4px; }
</style>
