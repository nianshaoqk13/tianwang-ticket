<template>
  <div>
    <el-tabs v-model="activeTab" @tab-change="loadData">
      <el-tab-pane label="待审核" name="PENDING" />
      <el-tab-pane label="已批准" name="APPROVED" />
      <el-tab-pane label="已完成" name="COMPLETED" />
      <el-tab-pane label="全部" name="" />
    </el-tabs>

    <el-table :data="list" v-loading="loading" size="small" stripe>
      <el-table-column label="时间" width="160">
        <template #default="{ row }">{{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm') }}</template>
      </el-table-column>
      <el-table-column label="物料" width="160">
        <template #default="{ row }">{{ row.item?.code }} {{ row.item?.name }}</template>
      </el-table-column>
      <el-table-column label="数量" prop="quantity" width="70" />
      <el-table-column label="调出" prop="fromLocation" width="90" />
      <el-table-column label="调入" prop="toLocation" width="90" />
      <el-table-column label="接收人" prop="toUser.realName" width="80" />
      <el-table-column label="申请人" prop="requester.realName" width="80" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }"><el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag></template>
      </el-table-column>
      <el-table-column label="原因" prop="reason" show-overflow-tooltip />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.status === 'PENDING'" size="small" type="success" plain @click="handleApprove(row)">批准</el-button>
          <el-button v-if="row.status === 'PENDING'" size="small" type="danger" plain @click="handleReject(row)">拒绝</el-button>
          <el-button v-if="row.status === 'APPROVED'" size="small" type="primary" @click="handleComplete(row)">确认完成</el-button>
          <el-tag v-if="row.status === 'COMPLETED'" type="info" size="small">已完成</el-tag>
          <el-tag v-if="row.status === 'REJECTED'" type="danger" size="small">已拒绝</el-tag>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination style="margin-top: 16px; justify-content: flex-end" v-model:current-page="page" :total="total" :page-size="20" layout="total, prev, pager, next" @current-change="loadData" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { inventoryApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const loading = ref(false);
const list = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const activeTab = ref('PENDING');

const statusMap: Record<string, {text:string;type:string}> = {
  PENDING: { text: '待审核', type: 'warning' }, APPROVED: { text: '已批准', type: '' },
  COMPLETED: { text: '已完成', type: 'success' }, REJECTED: { text: '已拒绝', type: 'danger' }, CANCELLED: { text: '已取消', type: 'info' },
};
const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';

const loadData = async () => {
  loading.value = true;
  try {
    const params: any = { page: page.value, pageSize: 20 };
    if (activeTab.value) params.status = activeTab.value;
    const res = await inventoryApi.transfers(params);
    list.value = res.data.list;
    total.value = res.data.total;
  } finally { loading.value = false; }
};

const handleApprove = (row: any) => {
  ElMessageBox.confirm('确认批准该调拨申请？', '批准调拨', { type: 'success' }).then(async () => {
    await inventoryApi.approveTransfer(row.id, { approved: true });
    ElMessage.success('已批准');
    loadData();
  });
};

const handleReject = (row: any) => {
  ElMessageBox.prompt('拒绝原因', '拒绝调拨', { type: 'warning' }).then(async ({ value }) => {
    await inventoryApi.approveTransfer(row.id, { approved: false, remark: value });
    ElMessage.success('已拒绝');
    loadData();
  });
};

const handleComplete = (row: any) => {
  ElMessageBox.confirm('确认调拨已完成（物资已到达）？', '完成调拨', { type: 'success' }).then(async () => {
    await inventoryApi.completeTransfer(row.id);
    ElMessage.success('调拨完成');
    loadData();
  });
};

onMounted(loadData);
</script>
