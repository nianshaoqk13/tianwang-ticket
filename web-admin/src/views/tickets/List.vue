<template>
  <div>
    <el-card class="card-container" style="margin-bottom: 16px">
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="filters.type" clearable placeholder="全部" style="width: 120px">
            <el-option v-for="t in typeOptions" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="filters.priority" clearable placeholder="全部" style="width: 100px">
            <el-option label="低" value="LOW" /><el-option label="普通" value="NORMAL" />
            <el-option label="高" value="HIGH" /><el-option label="紧急" value="URGENT" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-date-picker v-model="filters.dateRange" type="daterange" range-separator="-" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 260px" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="filters.keyword" placeholder="工单号/标题" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="success" @click="handleExport"><el-icon><Download /></el-icon> 导出</el-button>
        </el-form-item>
        <el-form-item style="float: right">
          <el-button type="primary" @click="$router.push('/tickets/create')"><el-icon><Plus /></el-icon> 创建工单</el-button>
          <el-button @click="downloadTemplate"><el-icon><Download /></el-icon> 模板</el-button>
          <el-button type="warning" @click="openSmartDispatch"><el-icon><MagicStick /></el-icon> 智能派单</el-button>
          <el-button @click="showImport = true"><el-icon><Upload /></el-icon> 导入</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="card-container">
      <el-table :data="tickets" v-loading="loading" empty-text="暂无工单数据" @row-click="(row: any) => $router.push(`/tickets/${row.id}`)" style="cursor: pointer">
        <el-table-column label="工单号" prop="ticketNo" width="140" />
        <el-table-column label="标题" prop="title" show-overflow-tooltip />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag :type="row.type === 'NEW_BUILD' ? 'warning' : ''" size="small" effect="plain">{{ typeText(row.type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="优先级" width="80">
          <template #default="{ row }">
            <el-tag :type="priorityType(row.priority)" size="small" effect="plain">{{ priorityText(row.priority) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="指派人" width="100">
          <template #default="{ row }">{{ row.assignee?.realName || '-' }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="130">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('MM-DD HH:mm') }}</template>
        </el-table-column>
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
          <el-dropdown-item v-if="canDelete" command="delete" divided style="color: #f56c6c">🗑️ 删除</el-dropdown-item>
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

    <!-- 指派弹窗 -->
    <el-dialog v-model="assignVisible" title="指派工单" width="400px">
      <el-select v-model="assigneeId" placeholder="选择维护人员" style="width: 100%">
        <el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" />
      </el-select>
      <template #footer>
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAssign" :loading="assignLoading">确认指派</el-button>
      </template>
    </el-dialog>

    <!-- 智能派单弹窗 -->
    <el-dialog v-model="dispatchVisible" title="⚡ 智能派单" width="680px" :close-on-click-modal="false">
      <div v-if="!dispatchResult">
        <div style="margin-bottom: 16px; padding: 14px; background: linear-gradient(135deg, #fff7e6, #fff1f0); border-radius: 10px; border: 1px solid #ffd591">
          <div style="font-weight: 600; color: #d46b08; margin-bottom: 8px">🤖 智能分配策略</div>
          <div style="font-size: 13px; color: #8c6800">
            根据各区域工单数量，按技术员当前工作量均衡分配。优先分配紧急工单，同区域工单尽量分配给同一技术员。
          </div>
        </div>

        <div style="margin-bottom: 12px; font-weight: 600; color: #1a1a2e">
          选择参与派单的技术员 <span style="color: #8c8c8c; font-weight: 400; font-size: 12px">（至少选1人）</span>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px">
          <div
            v-for="tech in technicians" :key="tech.id"
            @click="toggleDispatchTech(tech.id)"
            :style="{
              padding: '10px 18px', borderRadius: '10px', cursor: 'pointer', border: '2px solid',
              borderColor: dispatchSelected.includes(tech.id) ? '#1890ff' : '#e8e8e8',
              background: dispatchSelected.includes(tech.id) ? '#e6f7ff' : '#fff',
              transition: 'all 0.2s'
            }"
          >
            <div style="display: flex; align-items: center; gap: 8px">
              <div :style="{
                width: '20px', height: '20px', borderRadius: '4px', border: '2px solid',
                borderColor: dispatchSelected.includes(tech.id) ? '#1890ff' : '#d9d9d9',
                background: dispatchSelected.includes(tech.id) ? '#1890ff' : '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px'
              }">{{ dispatchSelected.includes(tech.id) ? '✓' : '' }}</div>
              <span style="font-weight: 600">{{ tech.realName }}</span>
              <el-tag size="small" type="info">{{ tech.activeTickets || 0 }} 单</el-tag>
            </div>
          </div>
        </div>

        <div v-if="dispatchSelected.length > 0" style="padding: 12px; background: #f6ffed; border-radius: 8px; border: 1px solid #b7eb8f">
          <div style="font-size: 13px; color: #389e0d">
            已选 {{ dispatchSelected.length }} 人 · 待分配工单将按工作量均衡分配
          </div>
        </div>
      </div>

      <div v-else>
        <div style="text-align: center; padding: 20px 0">
          <div style="font-size: 48px; margin-bottom: 12px">✅</div>
          <div style="font-size: 18px; font-weight: 600; color: #1a1a2e; margin-bottom: 8px">派单完成</div>
          <div style="color: #8c8c8c">共 {{ dispatchResult.total }} 个工单，成功分配 {{ dispatchResult.assigned }} 个</div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0">
          <div v-for="(info, id) in dispatchResult.byAssignee" :key="id"
            style="padding: 12px; background: #f0f5ff; border-radius: 8px; text-align: center">
            <div style="font-weight: 600; color: #1890ff; font-size: 16px">{{ info.count }}</div>
            <div style="font-size: 13px; color: #595959">{{ info.name }}</div>
          </div>
        </div>

        <div v-if="dispatchResult.byRegion" style="margin-top: 12px">
          <div style="font-size: 13px; font-weight: 600; color: #8c8c8c; margin-bottom: 8px">按区域</div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <el-tag v-for="(count, region) in dispatchResult.byRegion" :key="region" effect="plain">
              {{ region }}: {{ count }} 个
            </el-tag>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="dispatchVisible = false">{{ dispatchResult ? '关闭' : '取消' }}</el-button>
        <el-button v-if="!dispatchResult" type="warning" @click="executeSmartDispatch" :loading="dispatchLoading" :disabled="dispatchSelected.length === 0">
          🚀 执行派单
        </el-button>
      </template>
    </el-dialog>

    <!-- 导入弹窗 -->
    <el-dialog v-model="showImport" title="自适应批量导入工单" width="560px">
      <div style="margin-bottom:16px; padding:12px; background:#f0f9ff; border-radius:8px; border:1px solid #bae6fd">
        <p style="margin:0 0 8px; font-weight:600; color:#0369a1">📋 支持任意格式表格</p>
        <p style="margin:0; font-size:13px; color:#64748b">
          CSV / XLS / XLSX 均可，自动识别列名映射。<br/>
          必填: <code>标题</code> | 可选: <code>设备编号/名称</code> <code>类型</code> <code>优先级</code> <code>描述</code> <code>负责人</code>
        </p>
      </div>
      <el-upload drag :auto-upload="false" :limit="1" accept=".csv,.xls,.xlsx" :on-change="onImportFile" :file-list="importFileList">
        <el-icon size="40"><Upload /></el-icon>
        <div>拖拽或点击选择文件</div>
        <template #tip>
          <div style="font-size:12px; color:#909399; margin-top:8px">支持 .csv .xls .xlsx 格式，自动识别编码（UTF-8/GBK）</div>
        </template>
      </el-upload>
      <div v-if="importResult" style="margin-top:16px; padding:12px; border-radius:8px;" :style="importResult.failed > 0 ? 'background:#fef3c7;border:1px solid #fcd34d' : 'background:#dcfce7;border:1px solid #86efac'">
        <p style="margin:0 0 4px; font-weight:600">{{ importResult.failed > 0 ? '⚠️ 部分导入' : '✅ 导入成功' }}</p>
        <p style="margin:0; font-size:13px">共 {{ importResult.totalRows }} 行，成功 {{ importResult.success }} 条{{ importResult.failed > 0 ? '，失败 ' + importResult.failed + ' 条' : '' }}</p>
        <div v-if="importResult.mapping" style="margin-top:8px; font-size:12px; color:#64748b">
          列映射：<span v-for="(v, k) in importResult.mapping" :key="k" style="margin-right:8px">{{ k }}→{{ v }}</span>
        </div>
        <div v-if="importResult.errors?.length" style="margin-top:8px; font-size:12px; color:#dc2626">
          <p v-for="e in importResult.errors" :key="e" style="margin:2px 0">{{ e }}</p>
        </div>
      </div>
      <template #footer>
        <el-button @click="showImport=false; importResult=null">关闭</el-button>
        <el-button v-if="!importResult" type="primary" @click="handleImport" :loading="importing">开始导入</el-button>
        <el-button v-else type="primary" @click="importResult=null; importFile=null; importFileList=[]">继续导入</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ticketApi, userApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const userStore = useUserStore();
const canDelete = computed(() => {
  const u = userStore.user;
  return u && (u.username === 'admin' || u.username === 'zhangjun');
});
const loading = ref(false);
const showImport = ref(false);
const importing = ref(false);
const importResult = ref<any>(null);
const importFileList = ref<any[]>([]);
let importFile: File|null = null;
const tickets = ref<any[]>([]);
const filters = reactive({ status: '', type: '', priority: '', keyword: '', dateRange: null as any });
const pagination = reactive({ page: 1, pageSize: 20, total: 0 });
const assignVisible = ref(false);
const assignLoading = ref(false);
const assigneeId = ref('');
const technicians = ref<any[]>([]);
let currentTicket: any = null;

// 智能派单
const dispatchVisible = ref(false);
const dispatchLoading = ref(false);
const dispatchSelected = ref<string[]>([]);
const dispatchResult = ref<any>(null);

// 状态选项（去掉待审核）
const statusOptions = [
  { value: 'PENDING', label: '待处理' },
  { value: 'ASSIGNED', label: '已指派' },
  { value: 'IN_PROGRESS', label: '处理中' },
  { value: 'PENDING_REVIEW', label: '待审核' },
  { value: 'CLOSED', label: '已关闭' },
  { value: 'REOPENED', label: '已重开' },
];

// 类型选项（新建单独列出）
const typeOptions = [
  { value: 'FAULT_REPAIR', label: '故障维修' },
  { value: 'REGULAR_MAINT', label: '定期维护' },
  { value: 'EMERGENCY', label: '紧急抢修' },
  { value: 'INSPECTION', label: '巡检' },
  { value: 'UPGRADE', label: '升级改造' },
  { value: 'NEW_BUILD', label: '🔧 新建建设' },
  { value: 'OTHER', label: '其他' },
];

const statusMap: Record<string, any> = {
  PENDING: { text: '待处理', type: 'warning' },
  ASSIGNED: { text: '已指派', type: '' },
  IN_PROGRESS: { text: '处理中', type: 'success' },
  PENDING_REVIEW: { text: '待审核', type: 'danger' },
  COMPLETED: { text: '已完成', type: 'info' },
  CLOSED: { text: '已关闭', type: 'info' },
  REOPENED: { text: '已重开', type: 'danger' },
};
const priorityMap: Record<string, any> = {
  LOW: { text: '低', type: 'info' },
  NORMAL: { text: '普通', type: '' },
  HIGH: { text: '高', type: 'warning' },
  URGENT: { text: '紧急', type: 'danger' },
};
const typeMap: Record<string, string> = {
  FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
  INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
};

const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';
const typeText = (t: string) => typeMap[t] || t;

async function loadData() {
  loading.value = true;
  try {
    const params: any = { page: pagination.page, pageSize: pagination.pageSize };
    if (filters.status) params.status = filters.status;
    if (filters.type) params.type = filters.type;
    if (filters.priority) params.priority = filters.priority;
    if (filters.keyword) params.keyword = filters.keyword;
    if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
    const res = await ticketApi.list(params);
    tickets.value = res.data.list;
    pagination.total = res.data.total;
  } finally { loading.value = false; }
}

function search() { pagination.page = 1; loadData(); }
function resetFilters() {
  Object.assign(filters, { status: '', type: '', priority: '', keyword: '', dateRange: null });
  pagination.page = 1;
  loadData();
}
function handleExport() {
  const params: any = { range: 'custom' };
  if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
  else {
    const now = new Date();
    const start = new Date(now.getTime() - 30 * 86400000);
    params.startDate = start.toISOString().slice(0, 10);
    params.endDate = now.toISOString().slice(0, 10);
  }
  const q = new URLSearchParams(params).toString();
  window.open('/api/reports/tickets/export?' + q, '_blank');
}

function handleAction(cmd: string, row: any) {
  currentTicket = row;
  if (cmd === 'assign') {
    assigneeId.value = '';
    assignVisible.value = true;
    if (!technicians.value.length) userApi.technicians().then(r => technicians.value = r.data);
  } else if (cmd === 'close') {
    ElMessageBox.confirm('确认关闭该工单？', '提示', { type: 'warning' }).then(async () => {
      await ticketApi.close(row.id); ElMessage.success('已关闭'); loadData();
    });
  } else if (cmd === 'delete') {
    ElMessageBox.confirm('确认删除该工单？此操作不可恢复！', '⚠️ 删除工单', { type: 'error', confirmButtonText: '确认删除', cancelButtonText: '取消' }).then(async () => {
      await ticketApi.delete(row.id); ElMessage.success('工单已删除'); loadData();
    });
  } else if (cmd === 'reopen') {
    ElMessageBox.confirm('确认重开该工单？', '提示', { type: 'warning' }).then(async () => {
      await ticketApi.reopen(row.id, '管理员重开'); ElMessage.success('已重开'); loadData();
    });
  }
}

async function confirmAssign() {
  if (!assigneeId.value) return ElMessage.warning('请选择维护人员');
  assignLoading.value = true;
  try {
    await ticketApi.assign(currentTicket.id, assigneeId.value);
    ElMessage.success('指派成功'); assignVisible.value = false; loadData();
  } finally { assignLoading.value = false; }
}

// 智能派单
function openSmartDispatch() {
  dispatchSelected.value = [];
  dispatchResult.value = null;
  dispatchVisible.value = true;
  if (!technicians.value.length) {
    userApi.technicians().then(r => technicians.value = r.data);
  }
}

function toggleDispatchTech(id: string) {
  const idx = dispatchSelected.value.indexOf(id);
  if (idx >= 0) dispatchSelected.value.splice(idx, 1);
  else dispatchSelected.value.push(id);
}

async function executeSmartDispatch() {
  if (dispatchSelected.value.length === 0) return ElMessage.warning('请至少选择一个技术员');
  dispatchLoading.value = true;
  try {
    const res = await ticketApi.smartDispatch(dispatchSelected.value);
    dispatchResult.value = res.data;
    ElMessage.success('智能派单完成！');
    loadData();
  } catch (e: any) {
    ElMessage.error(e.message || '派单失败');
  } finally {
    dispatchLoading.value = false;
  }
}

function downloadTemplate() {
  fetch('/api/tickets/csv-template', { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } })
    .then(r => r.json()).then(res => {
      const b = new Blob([res.data.csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = '工单导入模板.csv'; a.click();
    });
}

function onImportFile(f: any) {
  importFile = f.raw;
  importFileList.value = [f];
  importResult.value = null;
}

async function handleImport() {
  if (!importFile) { ElMessage.warning('请选择文件'); return; }
  importing.value = true;
  importResult.value = null;
  const fd = new FormData(); fd.append('file', importFile);
  try {
    const r = await fetch('/api/tickets/adaptive-import', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
      body: fd,
    });
    const d = await r.json();
    if (d.code !== 0) { ElMessage.error(d.message || '导入失败'); return; }
    importResult.value = d.data;
    ElMessage.success(d.message);
    loadData();
  } catch(e: any) { ElMessage.error('导入失败: ' + (e.message || '未知错误')); }
  finally { importing.value = false; }
}

onMounted(() => {
  const route = useRoute();
  if (route.query.status) filters.status = route.query.status as string;
  if (route.query.priority) filters.priority = route.query.priority as string;
  if (route.query.type) filters.type = route.query.type as string;
  loadData();
});
</script>
