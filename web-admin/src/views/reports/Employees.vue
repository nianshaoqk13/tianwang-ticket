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
        <el-button type="success" :icon="Download" @click="exportReport">导出报表</el-button>
      </div>
    </el-card>

    <!-- 排行概览 -->
    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="8">
        <el-card header="完成率排行">
          <div ref="rateChartRef" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card header="工单量排行">
          <div ref="countChartRef" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card header="平均处理时长">
          <div ref="avgChartRef" style="height: 300px"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 员工明细表 -->
    <el-card header="员工工作明细" style="margin-top: 16px">
      <el-table :data="employees" size="small" stripe v-loading="loading" :default-sort="{ prop: 'totalAssigned', order: 'descending' }">
        <el-table-column label="姓名" prop="realName" width="100" fixed>
          <template #default="{ row }">
            <div style="display:flex;align-items:center;gap:6px">
              <el-avatar :size="24">{{ row.realName?.charAt(0) }}</el-avatar>
              <span>{{ row.realName }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="140">
          <template #default="{ row }">
            <el-tag v-if="row.permissionGroup && getGroupName(row.permissionGroup)" size="small" type="warning" effect="plain">{{ getGroupName(row.permissionGroup) }}</el-tag>
            <el-tag v-else :type="roleType(row.role)" size="small">{{ roleText(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="部门" prop="department" width="100" />
        <el-table-column label="电话" prop="phone" width="120" />
        <el-table-column label="分配工单" prop="totalAssigned" width="100" sortable>
          <template #default="{ row }"><el-badge :value="row.totalAssigned" :max="999" type="primary" /></template>
        </el-table-column>
        <el-table-column label="创建工单" prop="totalCreated" width="100" sortable />
        <el-table-column label="已完成" prop="completed" width="90" sortable>
          <template #default="{ row }"><span style="color:#67c23a;font-weight:600">{{ row.completed }}</span></template>
        </el-table-column>
        <el-table-column label="处理中" prop="inProgress" width="90" sortable>
          <template #default="{ row }"><span style="color:#409eff">{{ row.inProgress }}</span></template>
        </el-table-column>
        <el-table-column label="待处理" prop="pending" width="90" sortable>
          <template #default="{ row }"><span style="color:#e6a23c">{{ row.pending }}</span></template>
        </el-table-column>
        <el-table-column label="紧急" prop="urgent" width="80" sortable>
          <template #default="{ row }"><span style="color:#f56c6c;font-weight:600">{{ row.urgent }}</span></template>
        </el-table-column>
        <el-table-column label="完成率" width="120" sortable :sort-method="(a:any,b:any) => a.completionRate - b.completionRate">
          <template #default="{ row }">
            <el-progress :percentage="row.completionRate" :stroke-width="10" :color="rateColor(row.completionRate)" :format="() => row.completionRate + '%'" />
          </template>
        </el-table-column>
        <el-table-column label="平均时长" width="100" sortable :sort-method="(a:any,b:any) => a.avgProcessHours - b.avgProcessHours">
          <template #default="{ row }">{{ row.avgProcessHours }}h</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import { reportApi } from '@/api';
import { Download } from '@element-plus/icons-vue';
import * as echarts from 'echarts';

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
const employees = ref<any[]>([]);

const rateChartRef = ref();
const countChartRef = ref();
const avgChartRef = ref();

let rateChart: echarts.ECharts | null = null;
let countChart: echarts.ECharts | null = null;
let avgChart: echarts.ECharts | null = null;

const roleMap: Record<string, string> = { ADMIN: '管理员', MANAGER: '主管', TECHNICIAN: '技术员', VIEWER: '查看者' };
const permGroups = ref<any[]>([]);
const getGroupName = (id: string) => { const g = permGroups.value.find((x: any) => x.id === id); return g ? g.name : ''; };
const roleText = (r: string) => roleMap[r] || r;
const roleType = (r: string) => ({ ADMIN: 'danger', MANAGER: 'warning', TECHNICIAN: 'success', VIEWER: 'info' }[r] || '');

function rateColor(rate: number) {
  if (rate >= 80) return '#67c23a';
  if (rate >= 50) return '#e6a23c';
  return '#f56c6c';
}

function selectRange(val: string) {
  customMode.value = false;
  activeRange.value = val;
  customDates.value = null;
  fetchReport();
}

function onCustomDateChange(val: [string, string] | null) {
  if (val) fetchReport();
}

async function fetchReport() {
  loading.value = true;
  try {
    const params: any = {};
    if (customMode.value && customDates.value) {
      params.range = 'custom';
      params.startDate = customDates.value[0];
      params.endDate = customDates.value[1];
    } else {
      params.range = activeRange.value;
    }
    const res = await reportApi.employees(params);
    employees.value = res.data.employees;
    await nextTick();
    renderCharts();
  } finally {
    loading.value = false;
  }
}

function renderCharts() {
  const top = employees.value.slice(0, 8);
  const names = top.map(e => e.realName);

  // 完成率排行
  if (!rateChart) rateChart = echarts.init(rateChartRef.value);
  const sortedByRate = [...top].sort((a, b) => b.completionRate - a.completionRate);
  rateChart.setOption({
    tooltip: { trigger: 'axis', formatter: '{b}: {c}%' },
    grid: { left: 60, right: 20, bottom: 10, top: 10 },
    xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
    yAxis: { type: 'category', data: sortedByRate.map(e => e.realName), inverse: true },
    series: [{
      type: 'bar', data: sortedByRate.map(e => e.completionRate),
      itemStyle: { color: (p: any) => rateColor(p.value), borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', formatter: '{c}%' },
    }],
  });

  // 工单量排行
  if (!countChart) countChart = echarts.init(countChartRef.value);
  const sortedByCount = [...top].sort((a, b) => b.totalAssigned - a.totalAssigned);
  countChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 60, right: 20, bottom: 10, top: 10 },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sortedByCount.map(e => e.realName), inverse: true },
    series: [
      { name: '已完成', type: 'bar', stack: 'total', data: sortedByCount.map(e => e.completed), itemStyle: { color: '#67c23a' } },
      { name: '处理中', type: 'bar', stack: 'total', data: sortedByCount.map(e => e.inProgress), itemStyle: { color: '#409eff' } },
      { name: '待处理', type: 'bar', stack: 'total', data: sortedByCount.map(e => e.pending), itemStyle: { color: '#e6a23c' } },
    ],
  });

  // 平均处理时长
  if (!avgChart) avgChart = echarts.init(avgChartRef.value);
  const sortedByAvg = [...top].filter(e => e.avgProcessHours > 0).sort((a, b) => a.avgProcessHours - b.avgProcessHours);
  avgChart.setOption({
    tooltip: { trigger: 'axis', formatter: '{b}: {c} 小时' },
    grid: { left: 60, right: 20, bottom: 10, top: 10 },
    xAxis: { type: 'value', axisLabel: { formatter: '{value}h' } },
    yAxis: { type: 'category', data: sortedByAvg.map(e => e.realName), inverse: true },
    series: [{
      type: 'bar', data: sortedByAvg.map(e => e.avgProcessHours),
      itemStyle: { color: '#409eff', borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', formatter: '{c}h' },
    }],
  });
}

async function exportReport() {
  const params: any = {};
  if (customMode.value && customDates.value) {
    params.range = 'custom';
    params.startDate = customDates.value[0];
    params.endDate = customDates.value[1];
  } else {
    params.range = activeRange.value;
  }
  const query = new URLSearchParams(params).toString();
  try {
    const res = await fetch('/api/reports/employees/export?' + query, { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
    if (res.status === 401) { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/login'; return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = '员工报表.csv'; a.click(); URL.revokeObjectURL(url);
  } catch (e) { console.error(e); }
}

watch(customDates, (val) => {
  if (val) { customMode.value = true; activeRange.value = ''; }
});

onMounted(() => fetchReport());

window.addEventListener('resize', () => {
  rateChart?.resize();
  countChart?.resize();
  avgChart?.resize();
});
</script>

<style scoped>
.report-page { padding: 0; }
.filter-card :deep(.el-card__body) { padding: 16px; }
.filter-row { display: flex; justify-content: space-between; align-items: center; }
.quick-btns { display: flex; align-items: center; gap: 4px; }
</style>
