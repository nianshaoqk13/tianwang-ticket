<template>
  <div>
    <el-card style="margin-bottom: 16px">
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-date-picker v-model="filters.dateRange" type="daterange" range-separator="-" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 260px" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="filters.keyword" placeholder="报销单号/标题" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="success" @click="handleExport"><el-icon><Download /></el-icon> 导出</el-button>
        </el-form-item>
        <el-form-item style="float: right">
          <el-button type="primary" @click="$router.push('/expenses/create')"><el-icon><Plus /></el-icon> 新建报销</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Stats cards -->
    <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 16px">
      <div style="background: linear-gradient(135deg, #e6f7ff, #bae7ff); border-radius: 12px; padding: 16px; text-align: center">
        <div style="font-size: 28px; font-weight: 700; color: #1890ff">{{ stats.total }}</div>
        <div style="font-size: 12px; color: #096dd9">全部</div>
      </div>
      <div style="background: linear-gradient(135deg, #fff7e6, #ffd591); border-radius: 12px; padding: 16px; text-align: center">
        <div style="font-size: 28px; font-weight: 700; color: #fa8c16">{{ stats.submitted }}</div>
        <div style="font-size: 12px; color: #d46b08">待审批</div>
      </div>
      <div style="background: linear-gradient(135deg, #f6ffed, #b7eb8f); border-radius: 12px; padding: 16px; text-align: center">
        <div style="font-size: 28px; font-weight: 700; color: #52c41a">{{ stats.approved }}</div>
        <div style="font-size: 12px; color: #389e0d">已批准</div>
      </div>
      <div style="background: linear-gradient(135deg, #f9f0ff, #d3adf7); border-radius: 12px; padding: 16px; text-align: center">
        <div style="font-size: 28px; font-weight: 700; color: #722ed1">{{ stats.paid }}</div>
        <div style="font-size: 12px; color: #531dab">已支付</div>
      </div>
      <div style="background: linear-gradient(135deg, #1a1a2e, #16213e); border-radius: 12px; padding: 16px; text-align: center">
        <div style="font-size: 28px; font-weight: 700; color: #36cfc9">¥{{ stats.totalAmount.toFixed(2) }}</div>
        <div style="font-size: 12px; color: rgba(255,255,255,0.6)">总金额</div>
      </div>
    </div>

    <el-card>
      <el-table :data="list" v-loading="loading" empty-text="暂无报销记录" @row-click="(row: any) => $router.push('/expenses/' + row.id)" style="cursor: pointer">
        <el-table-column label="报销单号" prop="claimNo" width="160" />
        <el-table-column label="标题" prop="title" show-overflow-tooltip />
        <el-table-column label="金额" width="100">
          <template #default="{ row }">
            <span style="font-weight: 600; color: #f5222d">¥{{ row.totalAmount.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small" effect="dark">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="报销人" width="100">
          <template #default="{ row }">{{ row.creator?.realName }}</template>
        </el-table-column>
        <el-table-column label="审批人" width="100">
          <template #default="{ row }">{{ row.approver?.realName || '-' }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="130">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'SUBMITTED' && userStore.isManager" type="success" size="small" @click.stop="handleApprove(row)">审批</el-button>
            <el-button v-if="row.status === 'APPROVED' && userStore.isManager" type="primary" size="small" @click.stop="handlePay(row)">支付</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :total="total" :page-sizes="[10,20,50]" layout="total, sizes, prev, pager, next" @change="loadData" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { expenseApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const userStore = useUserStore();
const loading = ref(false);
const list = ref<any[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const stats = ref({ total: 0, submitted: 0, approved: 0, paid: 0, totalAmount: 0 });
const filters = reactive({ status: '', keyword: '', dateRange: null as any });

const statusOptions = [
  { value: 'DRAFT', label: '草稿' },
  { value: 'SUBMITTED', label: '已提交' },
  { value: 'APPROVED', label: '已批准' },
  { value: 'REJECTED', label: '已拒绝' },
  { value: 'PAID', label: '已支付' },
  { value: 'CANCELLED', label: '已取消' },
];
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
    const params: any = { page: page.value, pageSize: pageSize.value };
    if (filters.status) params.status = filters.status;
    if (filters.keyword) params.keyword = filters.keyword;
    if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
    const [listRes, statsRes] = await Promise.all([
      expenseApi.list(params),
      expenseApi.stats(),
    ]);
    list.value = listRes.data.list;
    total.value = listRes.data.total;
    stats.value = statsRes.data;
  } finally { loading.value = false; }
}

function search() { page.value = 1; loadData(); }
function resetFilters() { filters.status = ''; filters.keyword = ''; filters.dateRange = null; page.value = 1; loadData(); }
function handleExport() {
  const params: any = {};
  if (filters.status) params.status = filters.status;
  if (filters.keyword) params.keyword = filters.keyword;
  if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
  expenseApi.exportCsv(params);
}

async function handleApprove(row: any) {
  ElMessageBox.prompt('审批意见（留空=批准，填写=拒绝）', '审批报销单', {
    confirmButtonText: '批准', cancelButtonText: '拒绝', inputPlaceholder: '留空则批准，填写则拒绝',
  }).then(async ({ value }) => {
    if (value) {
      await expenseApi.approve(row.id, false, value);
      ElMessage.success('已拒绝');
    } else {
      await expenseApi.approve(row.id, true);
      ElMessage.success('已批准');
    }
    loadData();
  }).catch(() => {
    ElMessageBox.prompt('请输入拒绝原因', '拒绝报销', { confirmButtonText: '确认拒绝', cancelButtonText: '取消' }).then(async ({ value }) => {
      if (value) { await expenseApi.approve(row.id, false, value); ElMessage.success('已拒绝'); loadData(); }
    }).catch(() => {});
  });
}

async function handlePay(row: any) {
  ElMessageBox.confirm('确认标记该报销单为已支付？', '确认', { type: 'warning' }).then(async () => {
    await expenseApi.pay(row.id);
    ElMessage.success('已标记支付');
    loadData();
  });
}

onMounted(() => loadData());
</script>
