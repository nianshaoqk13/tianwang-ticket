<template>
  <div>
    <el-card class="card-container" style="margin-bottom: 16px">
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态"><el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px"><el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" /></el-select></el-form-item>
        <el-form-item label="优先级"><el-select v-model="filters.priority" clearable placeholder="全部" style="width: 100px"><el-option label="低" value="LOW" /><el-option label="普通" value="NORMAL" /><el-option label="高" value="HIGH" /><el-option label="紧急" value="URGENT" /></el-select></el-form-item>
        <el-form-item><el-input v-model="filters.keyword" placeholder="工单号/标题" clearable /></el-form-item>
        <el-form-item><el-button type="primary" @click="loadData"><el-icon><Search /></el-icon> 查询</el-button><el-button @click="resetFilters">重置</el-button></el-form-item>
        <el-form-item style="float: right"><el-button type="primary" @click="$router.push('/tickets/create')"><el-icon><Plus /></el-icon> 创建工单</el-button></el-form-item>
      </el-form>
    </el-card>

    <el-card class="card-container">
      <el-table :data="tickets" v-loading="loading" @row-click="(row: any) => $router.push(`/tickets/${row.id}`)" style="cursor: pointer">
        <el-table-column label="工单号" prop="ticketNo" width="140" />
        <el-table-column label="标题" prop="title" show-overflow-tooltip />
        <el-table-column label="类型" prop="type" width="90"><template #default="{ row }">{{ typeText(row.type) }}</template></el-table-column>
        <el-table-column label="优先级" prop="priority" width="80"><template #default="{ row }"><el-tag :type="priorityType(row.priority)" size="small" effect="plain">{{ priorityText(row.priority) }}</el-tag></template></el-table-column>
        <el-table-column label="状态" prop="status" width="100"><template #default="{ row }"><el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag></template></el-table-column>
        <el-table-column label="指派人" width="100"><template #default="{ row }">{{ row.assignee?.realName || '-' }}</template></el-table-column>
        <el-table-column label="创建时间" width="130"><template #default="{ row }">{{ dayjs(row.createdAt).format('MM-DD HH:mm') }}</template></el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click.stop="$router.push(`/tickets/${row.id}`)">详情</el-button>
            <el-dropdown v-if="userStore.isManager" @command="(cmd: string) => handleAction(cmd, row)" trigger="click">
              <el-button size="small" @click.stop>更多<el-icon><ArrowDown /></el-icon></el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="row.status === 'PENDING'" command="assign">指派</el-dropdown-item>
                  <el-dropdown-item v-if="row.status === 'PENDING_REVIEW'" command="close">关闭</el-dropdown-item>
                  <el-dropdown-item v-if="['COMPLETED','CLOSED'].includes(row.status)" command="reopen">重开</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10,20,50]" layout="total, sizes, prev, pager, next" @change="loadData" />
      </div>
    </el-card>

    <el-dialog v-model="assignVisible" title="指派工单" width="400px">
      <el-select v-model="assigneeId" placeholder="选择维护人员" style="width: 100%">
        <el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" />
      </el-select>
      <template #footer><el-button @click="assignVisible = false">取消</el-button><el-button type="primary" @click="confirmAssign" :loading="assignLoading">确认指派</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ticketApi, userApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const userStore = useUserStore();
const loading = ref(false);
const tickets = ref<any[]>([]);
const filters = reactive({ status: '', priority: '', keyword: '' });
const pagination = reactive({ page: 1, pageSize: 20, total: 0 });
const assignVisible = ref(false);
const assignLoading = ref(false);
const assigneeId = ref('');
const technicians = ref<any[]>([]);
let currentTicket: any = null;

const statusOptions = [{ value: 'PENDING', label: '待处理' }, { value: 'ASSIGNED', label: '已指派' }, { value: 'IN_PROGRESS', label: '处理中' }, { value: 'PENDING_REVIEW', label: '待审核' }, { value: 'COMPLETED', label: '已完成' }, { value: 'CLOSED', label: '已关闭' }];
const statusMap: Record<string, any> = { PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' }, IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' }, COMPLETED: { text: '已完成', type: 'info' }, CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' } };
const priorityMap: Record<string, any> = { LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' }, HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' } };
const typeMap: Record<string, string> = { FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修', INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他' };

const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';
const typeText = (t: string) => typeMap[t] || t;

async function loadData() {
  loading.value = true;
  try {
    const res = await ticketApi.list({ page: pagination.page, pageSize: pagination.pageSize, ...filters });
    tickets.value = res.data.list;
    pagination.total = res.data.total;
  } finally { loading.value = false; }
}

function resetFilters() { Object.assign(filters, { status: '', priority: '', keyword: '' }); pagination.page = 1; loadData(); }

function handleAction(cmd: string, row: any) {
  currentTicket = row;
  if (cmd === 'assign') { assigneeId.value = ''; assignVisible.value = true; if (!technicians.value.length) userApi.technicians().then(r => technicians.value = r.data); }
  else if (cmd === 'close') {
    ElMessageBox.confirm('确认关闭该工单？', '提示', { type: 'warning' }).then(async () => { await ticketApi.close(row.id); ElMessage.success('已关闭'); loadData(); });
  } else if (cmd === 'reopen') {
    ElMessageBox.confirm('确认重开该工单？', '提示', { type: 'warning' }).then(async () => { await ticketApi.reopen(row.id, '管理员重开'); ElMessage.success('已重开'); loadData(); });
  }
}

async function confirmAssign() {
  if (!assigneeId.value) return ElMessage.warning('请选择维护人员');
  assignLoading.value = true;
  try { await ticketApi.assign(currentTicket.id, assigneeId.value); ElMessage.success('指派成功'); assignVisible.value = false; loadData(); }
  finally { assignLoading.value = false; }
}

onMounted(loadData);
</script>
