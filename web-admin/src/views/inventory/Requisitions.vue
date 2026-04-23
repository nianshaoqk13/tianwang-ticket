<template>
  <div>
    <el-card style="margin-bottom: 16px">
      <el-form :inline="true">
        <el-form-item label="类型">
          <el-select v-model="filters.type" clearable placeholder="全部" style="width: 120px">
            <el-option label="领用" value="REQUISITION" />
            <el-option label="退还" value="RETURN" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
            <el-option label="待审批" value="PENDING" />
            <el-option label="已批准" value="APPROVED" />
            <el-option label="已拒绝" value="REJECTED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-date-picker v-model="filters.dateRange" type="daterange" range-separator="-" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 260px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="success" @click="handleExport"><el-icon><Download /></el-icon> 导出</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <div style="margin-bottom: 12px; display: flex; gap: 8px;">
        <el-button type="success" :disabled="selectedIds.length === 0" @click="batchApprove">
          <el-icon><Check /></el-icon> 批量批准 ({{ selectedIds.length }})
        </el-button>
        <el-button type="danger" :disabled="selectedIds.length === 0" @click="batchReject">
          <el-icon><Close /></el-icon> 批量拒绝 ({{ selectedIds.length }})
        </el-button>
      </div>
      <el-table :data="list" v-loading="loading" @selection-change="onSelectionChange" empty-text="暂无领用/退还记录">
        <el-table-column type="selection" width="45" :selectable="(row: any) => row.status === 'PENDING'" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag :type="row.type === 'REQUISITION' ? 'primary' : 'warning'" size="small">
              {{ row.type === 'REQUISITION' ? '领用' : '退还' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申请人" width="100">
          <template #default="{ row }">{{ row.requester?.realName || '-' }}</template>
        </el-table-column>
        <el-table-column label="物料" min-width="300">
          <template #default="{ row }">
            <div v-for="item in row.items" :key="item.id" style="margin-bottom: 4px;">
              <el-tag size="small" type="info" style="margin-right: 4px;">{{ item.quantity }}{{ item.item?.unit }}</el-tag>
              {{ item.item?.name }} ({{ item.item?.code }})
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审批人" width="100">
          <template #default="{ row }">{{ row.approver?.realName || '-' }}</template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" width="150" show-overflow-tooltip />
        <el-table-column label="时间" width="160">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'PENDING'">
              <el-button size="small" type="success" @click="handleApprove(row)">批准</el-button>
              <el-button size="small" type="danger" @click="handleReject(row)">拒绝</el-button>
            </template>
            <el-button v-else size="small" @click="showDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10,20,50]" layout="total, sizes, prev, pager, next" @change="loadData" />
      </div>
    </el-card>

    <!-- 审批弹窗 -->
    <el-dialog v-model="approveVisible" :title="approveAction === 'approve' ? '批准申请' : '拒绝申请'" width="500px">
      <template v-if="currentReq">
        <p><b>{{ currentReq.type === 'REQUISITION' ? '领用' : '退还' }}申请</b> — {{ currentReq.requester?.realName }}</p>
        <el-table :data="currentReq.items" size="small" style="margin: 16px 0">
          <el-table-column label="物料" prop="item.name" />
          <el-table-column label="编码" prop="item.code" width="100" />
          <el-table-column label="申请数量" width="100">
            <template #default="{ row }">{{ row.quantity }}{{ row.item?.unit }}</template>
          </el-table-column>
          <el-table-column v-if="approveAction === 'approve'" label="批准数量" width="130">
            <template #default="{ row }">
              <el-input-number v-model="approveForm.quantities[row.itemId]" :min="0" :max="row.quantity" size="small" />
            </template>
          </el-table-column>
        </el-table>
        <el-form-item v-if="approveAction === 'reject'" label="拒绝原因">
          <el-input v-model="rejectReason" type="textarea" :rows="2" placeholder="填写拒绝原因" />
        </el-form-item>
      </template>
      <template #footer>
        <el-button @click="approveVisible = false">取消</el-button>
        <el-button :type="approveAction === 'approve' ? 'success' : 'danger'" @click="confirmApprove" :loading="submitting">
          {{ approveAction === 'approve' ? '确认批准' : '确认拒绝' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="申请详情" width="500px">
      <template v-if="currentReq">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="类型">{{ currentReq.type === 'REQUISITION' ? '领用' : '退还' }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ statusText(currentReq.status) }}</el-descriptions-item>
          <el-descriptions-item label="申请人">{{ currentReq.requester?.realName }}</el-descriptions-item>
          <el-descriptions-item label="审批人">{{ currentReq.approver?.realName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="申请时间">{{ formatTime(currentReq.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="审批时间">{{ currentReq.approvedAt ? formatTime(currentReq.approvedAt) : '-' }}</el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">{{ currentReq.remark || '-' }}</el-descriptions-item>
          <el-descriptions-item v-if="currentReq.rejectReason" label="拒绝原因" :span="2">{{ currentReq.rejectReason }}</el-descriptions-item>
        </el-descriptions>
        <el-table :data="currentReq.items" size="small" style="margin-top: 16px">
          <el-table-column label="物料名称" prop="item.name" />
          <el-table-column label="编码" prop="item.code" width="100" />
          <el-table-column label="单位" prop="item.unit" width="60" />
          <el-table-column label="申请数量" prop="quantity" width="90" />
          <el-table-column label="批准数量" width="90">
            <template #default="{ row }">{{ row.approvedQty ?? '-' }}</template>
          </el-table-column>
        </el-table>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { inventoryApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const loading = ref(false);
const submitting = ref(false);
const list = ref<any[]>([]);
const approveVisible = ref(false);
const detailVisible = ref(false);
const approveAction = ref<'approve' | 'reject'>('approve');
const currentReq = ref<any>(null);
const rejectReason = ref('');
const selectedIds = ref<string[]>([]);
function onSelectionChange(rows: any[]) { selectedIds.value = rows.map(r => r.id); }
const approveForm = reactive<{ quantities: Record<string, number> }>({ quantities: {} });

const filters = reactive({ type: '', status: '', dateRange: null as any });
const pagination = reactive({ page: 1, pageSize: 20, total: 0 });

const statusMap: Record<string, any> = {
  PENDING: { text: '待审批', type: 'warning' },
  APPROVED: { text: '已批准', type: 'success' },
  REJECTED: { text: '已拒绝', type: 'danger' },
};
const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || 'info';
const formatTime = (t: string) => t ? new Date(t).toLocaleString('zh-CN') : '-';

async function loadData() {
  loading.value = true;
  try {
    const params: any = { page: pagination.page, pageSize: pagination.pageSize };
    if (filters.type) params.type = filters.type;
    if (filters.status) params.status = filters.status;
    if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
    const res = await inventoryApi.listRequisitions(params);
    list.value = res.data.list;
    pagination.total = res.data.total;
  } finally { loading.value = false; }
}

function search() { pagination.page = 1; loadData(); }
function resetFilters() { filters.type = ''; filters.status = ''; filters.dateRange = null; pagination.page = 1; loadData(); }
function handleExport() {
  const params: any = {};
  if (filters.type) params.type = filters.type;
  if (filters.status) params.status = filters.status;
  if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
  inventoryApi.exportRequisitions(params);
}

function handleApprove(row: any) {
  currentReq.value = row;
  approveAction.value = 'approve';
  approveForm.quantities = {};
  row.items.forEach((item: any) => { approveForm.quantities[item.itemId] = item.quantity; });
  approveVisible.value = true;
}

function handleReject(row: any) {
  currentReq.value = row;
  approveAction.value = 'reject';
  rejectReason.value = '';
  approveVisible.value = true;
}

function showDetail(row: any) {
  currentReq.value = row;
  detailVisible.value = true;
}

async function confirmApprove() {
  if (!currentReq.value) return;
  submitting.value = true;
  try {
    if (approveAction.value === 'approve') {
      const items = currentReq.value.items.map((item: any) => ({
        itemId: item.itemId,
        approvedQty: approveForm.quantities[item.itemId] ?? item.quantity,
      }));
      await inventoryApi.approveRequisition(currentReq.value.id, { approved: true, items });
      ElMessage.success('已批准');
    } else {
      await inventoryApi.approveRequisition(currentReq.value.id, { approved: false, rejectReason: rejectReason.value });
      ElMessage.success('已拒绝');
    }
    approveVisible.value = false;
    loadData();
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败');
  } finally { submitting.value = false; }
}

async function batchApprove() {
  if (selectedIds.value.length === 0) return;
  ElMessageBox.confirm('确认批量批准 ' + selectedIds.value.length + ' 条申请？', '批量批准', { type: 'warning' }).then(async () => {
    for (const id of selectedIds.value) {
      const req = list.value.find(r => r.id === id);
      if (!req) continue;
      const items = req.items.map((item: any) => ({ itemId: item.itemId, approvedQty: item.quantity }));
      try { await inventoryApi.approveRequisition(id, { approved: true, items }); } catch(e) {}
    }
    ElMessage.success('批量批准完成');
    selectedIds.value = [];
    loadData();
  }).catch(() => {});
}

async function batchReject() {
  if (selectedIds.value.length === 0) return;
  ElMessageBox.prompt('填写拒绝原因', '批量拒绝', { type: 'warning' }).then(async ({ value }) => {
    for (const id of selectedIds.value) {
      try { await inventoryApi.approveRequisition(id, { approved: false, rejectReason: value || '批量拒绝' }); } catch(e) {}
    }
    ElMessage.success('批量拒绝完成');
    selectedIds.value = [];
    loadData();
  }).catch(() => {});
}

onMounted(() => { loadData(); });
</script>
