<template>
  <div v-loading="loading">
    <el-card class="card-container" v-if="claim">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <div>
            <span style="font-weight: 600; font-size: 16px">{{ claim.claimNo }}</span>
            <el-tag :type="statusType(claim.status)" size="small" effect="dark" style="margin-left: 8px">{{ statusText(claim.status) }}</el-tag>
          </div>
          <div>
            <el-button v-if="claim.status === 'DRAFT' || claim.status === 'REJECTED'" type="primary" @click="$router.push('/expenses/create?edit=' + claim.id)">编辑</el-button>
            <el-button v-if="claim.status === 'DRAFT' || claim.status === 'REJECTED'" type="success" @click="handleSubmit">提交</el-button>
            <el-button v-if="claim.status === 'SUBMITTED' && userStore.isManager" type="success" @click="handleApprove(true)">批准</el-button>
            <el-button v-if="claim.status === 'SUBMITTED' && userStore.isManager" type="danger" @click="handleApprove(false)">拒绝</el-button>
            <el-button v-if="claim.status === 'APPROVED' && userStore.isManager" type="primary" @click="handlePay">标记已支付</el-button>
            <el-button v-if="['DRAFT','SUBMITTED'].includes(claim.status)" @click="handleCancel">取消报销</el-button>
            <el-button @click="$router.back()">返回</el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="标题">{{ claim.title }}</el-descriptions-item>
        <el-descriptions-item label="总金额">
          <span style="font-size: 18px; font-weight: 700; color: #f5222d">¥{{ claim.totalAmount.toFixed(2) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="报销人">{{ claim.creator?.realName }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ dayjs(claim.createdAt).format('YYYY-MM-DD HH:mm') }}</el-descriptions-item>
        <el-descriptions-item label="审批人">{{ claim.approver?.realName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="审批时间">{{ claim.approvedAt ? dayjs(claim.approvedAt).format('YYYY-MM-DD HH:mm') : '-' }}</el-descriptions-item>
        <el-descriptions-item v-if="claim.rejectReason" label="拒绝原因" :span="2">
          <span style="color: #f5222d">{{ claim.rejectReason }}</span>
        </el-descriptions-item>
        <el-descriptions-item v-if="claim.ticket" label="关联工单" :span="2">
          <el-link type="primary" @click="$router.push('/tickets/' + claim.ticket.id)">{{ claim.ticket.ticketNo }} - {{ claim.ticket.title }}</el-link>
        </el-descriptions-item>
        <el-descriptions-item v-if="claim.remark" label="备注" :span="2">{{ claim.remark }}</el-descriptions-item>
      </el-descriptions>

      <h4 style="margin: 20px 0 12px">费用明细</h4>
      <el-table :data="claim.items" border size="small">
        <el-table-column label="类型" width="120">
          <template #default="{ row }">{{ categoryText(row.category) }}</template>
        </el-table-column>
        <el-table-column label="金额" width="120">
          <template #default="{ row }"><span style="font-weight: 600; color: #f5222d">¥{{ row.amount.toFixed(2) }}</span></template>
        </el-table-column>
        <el-table-column label="说明" prop="description" />
        <el-table-column label="日期" width="120">
          <template #default="{ row }">{{ dayjs(row.expenseDate).format('YYYY-MM-DD') }}</template>
        </el-table-column>
        <el-table-column label="地点" prop="location" width="120" />
        <el-table-column label="收据" width="80">
          <template #default="{ row }">
            <el-image v-if="row.receiptPhoto" :src="row.receiptPhoto" :preview-src-list="[row.receiptPhoto]" style="width: 40px; height: 40px" fit="cover" />
            <span v-else>-</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { expenseApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const claim = ref<any>(null);

const categoryMap: Record<string, string> = {
  TRAVEL: '交通费', MEAL: '餐饮费', ACCOMMODATION: '住宿费',
  MATERIAL: '材料费', TOOL: '工具费', COMMUNICATION: '通讯费',
  FUEL: '油费', OTHER: '其他',
};
const categoryText = (c: string) => categoryMap[c] || c;

const statusMap: Record<string, any> = {
  DRAFT: { text: '草稿', type: 'info' }, SUBMITTED: { text: '已提交', type: 'warning' },
  APPROVED: { text: '已批准', type: 'success' }, REJECTED: { text: '已拒绝', type: 'danger' },
  PAID: { text: '已支付', type: '' }, CANCELLED: { text: '已取消', type: 'info' },
};
const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';

async function loadData() {
  loading.value = true;
  try {
    const res = await expenseApi.detail(route.params.id as string);
    claim.value = res.data;
  } finally { loading.value = false; }
}

async function handleSubmit() {
  await expenseApi.submit(claim.value.id);
  ElMessage.success('已提交');
  loadData();
}

async function handleApprove(approved: boolean) {
  if (approved) {
    await expenseApi.approve(claim.value.id, true);
    ElMessage.success('已批准');
  } else {
    const { value } = await ElMessageBox.prompt('请输入拒绝原因', '拒绝', { confirmButtonText: '确认', cancelButtonText: '取消' });
    if (value) { await expenseApi.approve(claim.value.id, false, value); ElMessage.success('已拒绝'); }
  }
  loadData();
}

async function handlePay() {
  await expenseApi.pay(claim.value.id);
  ElMessage.success('已标记支付');
  loadData();
}

async function handleCancel() {
  ElMessageBox.confirm('确认取消该报销单？', '提示', { type: 'warning' }).then(async () => {
    await expenseApi.cancel(claim.value.id);
    ElMessage.success('已取消');
    loadData();
  });
}

onMounted(() => loadData());
</script>
