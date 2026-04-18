<template>
  <div>
    <el-row :gutter="16">
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="待处理工单" :value="stats.pending"><template #prefix><el-icon color="#e6a23c"><Clock /></el-icon></template></el-statistic></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="处理中" :value="stats.inProgress"><template #prefix><el-icon color="#409eff"><Refresh /></el-icon></template></el-statistic></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="今日工单" :value="stats.today"><template #prefix><el-icon color="#67c23a"><Calendar /></el-icon></template></el-statistic></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="紧急工单" :value="stats.urgent"><template #prefix><el-icon color="#f56c6c"><Warning /></el-icon></template></el-statistic></el-card></el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="8">
        <el-card header="设备状态概览">
          <el-row :gutter="16">
            <el-col :span="12"><el-statistic title="在线" :value="deviceStats.online" /></el-col>
            <el-col :span="12"><el-statistic title="离线" :value="deviceStats.offline" /></el-col>
            <el-col :span="12" style="margin-top: 16px"><el-statistic title="故障" :value="deviceStats.fault" /></el-col>
            <el-col :span="12" style="margin-top: 16px"><el-statistic title="维护中" :value="deviceStats.maintenance" /></el-col>
          </el-row>
        </el-card>
      </el-col>
      <el-col :span="16">
        <el-card header="最近工单">
          <el-table :data="recentTickets" size="small" v-loading="loading">
            <el-table-column label="工单号" prop="ticketNo" width="140">
              <template #default="{ row }"><el-link type="primary" @click="$router.push(`/tickets/${row.id}`)">{{ row.ticketNo }}</el-link></template>
            </el-table-column>
            <el-table-column label="标题" prop="title" show-overflow-tooltip />
            <el-table-column label="状态" prop="status" width="100">
              <template #default="{ row }"><el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag></template>
            </el-table-column>
            <el-table-column label="优先级" prop="priority" width="80">
              <template #default="{ row }"><el-tag :type="priorityType(row.priority)" size="small" effect="plain">{{ priorityText(row.priority) }}</el-tag></template>
            </el-table-column>
            <el-table-column label="创建时间" prop="createdAt" width="130">
              <template #default="{ row }">{{ dayjs(row.createdAt).format('MM-DD HH:mm') }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { dashboardApi } from '@/api';
import dayjs from 'dayjs';

const loading = ref(false);
const stats = ref({ pending: 0, inProgress: 0, today: 0, urgent: 0 });
const deviceStats = ref({ total: 0, online: 0, offline: 0, fault: 0, maintenance: 0 });
const recentTickets = ref<any[]>([]);

const statusMap: Record<string, any> = { PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' }, IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' }, COMPLETED: { text: '已完成', type: 'info' }, CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' } };
const priorityMap: Record<string, any> = { LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' }, HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' } };

const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';

onMounted(async () => {
  loading.value = true;
  try {
    const [statsRes, recentRes] = await Promise.all([dashboardApi.stats(), dashboardApi.recentTickets(8)]);
    const d = statsRes.data;
    stats.value = { pending: d.tickets.pending, inProgress: d.tickets.inProgress, today: d.tickets.today, urgent: d.tickets.urgent };
    deviceStats.value = d.devices;
    recentTickets.value = recentRes.data;
  } finally { loading.value = false; }
});
</script>
