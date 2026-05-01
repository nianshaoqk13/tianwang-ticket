<template>
  <div class="ticket-list-page">
    <!-- 筛选卡片 -->
    <el-card class="card-container filter-card">
      <div class="filter-row">
        <div class="filter-group">
          <label class="filter-label">状态</label>
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 130px" size="default">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </div>
        <div class="filter-group">
          <label class="filter-label">类型</label>
          <el-select v-model="filters.type" clearable placeholder="全部" style="width: 140px" size="default">
            <el-option v-for="t in typeOptions" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </div>
        <div class="filter-group">
          <label class="filter-label">优先级</label>
          <el-select v-model="filters.priority" clearable placeholder="全部" style="width: 110px" size="default">
            <el-option label="低" value="LOW" /><el-option label="普通" value="NORMAL" />
            <el-option label="高" value="HIGH" /><el-option label="紧急" value="URGENT" />
          </el-select>
        </div>
        <div class="filter-group">
          <label class="filter-label">日期</label>
          <div style="display:flex;align-items:center;gap:8px">
            <el-date-picker v-model="filters.dateRange" type="daterange" range-separator="-" start-placeholder="开始" end-placeholder="结束" value-format="YYYY-MM-DD" style="width: 240px" size="default" />
            <div class="quick-dates">
              <el-button v-for="q in quickDates" :key="q.label" :type="activeQuick === q.label ? 'primary' : ''" link size="small" @click="applyQuickDate(q)">{{ q.label }}</el-button>
            </div>
          </div>
        </div>
        <div class="filter-group">
          <label class="filter-label">搜索</label>
          <el-input v-model="filters.keyword" placeholder="工单号/标题" clearable style="width: 180px" size="default" />
        </div>
        <div class="filter-group">
          <label class="filter-label">区域</label>
          <el-select v-model="filters.regionId" clearable placeholder="全部" style="width: 120px" size="default" @change="onRegionFilterChange">
            <el-option v-for="r in regions" :key="r.id" :label="r.name" :value="r.id" />
          </el-select>
        </div>
        <div class="filter-group">
          <label class="filter-label">项目</label>
          <el-select v-model="filters.categoryId" clearable placeholder="全部" style="width: 140px" size="default" @change="loadTickets">
            <el-option v-for="c in filteredCatOptions" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </div>
        <div class="filter-actions">
          <el-button type="primary" @click="search"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </div>
      </div>
      <div class="filter-row filter-row-actions">
        <el-button type="primary" @click="$router.push('/tickets/create')"><el-icon><Plus /></el-icon> 创建工单</el-button>
        <el-button @click="downloadTemplate"><el-icon><Download /></el-icon> 模板</el-button>
        <el-button type="warning" @click="openSmartDispatch"><el-icon><MagicStick /></el-icon> 智能派单</el-button>
        <el-button type="warning" @click="showSmartImport = true"><el-icon><Upload /></el-icon> 智能导入</el-button>
        <el-button type="success" @click="handleExport" style="margin-left: auto"><el-icon><Download /></el-icon> 导出</el-button>
        
      </div>
    </el-card>

    <!-- 工单表格 -->
    <el-card class="card-container table-card">
      <el-table :data="tickets" v-loading="loading" empty-text="暂无工单数据" @row-click="(row: any) => $router.push(`/tickets/${row.id}`)" style="cursor: pointer" highlight-current-row>
        <el-table-column label="工单号" prop="ticketNo" width="140">
          <template #default="{ row }">
            <span class="ticket-no-cell">{{ row.ticketNo }}</span>
          </template>
        </el-table-column>
        <el-table-column label="标题" min-width="200"><template #default="{ row }"><span>{{ row.title }}</span><el-tag v-if="row.helpNeeded" type="danger" size="small" effect="dark" style="margin-left:8px">🆘 协助</el-tag></template></el-table-column>
        <el-table-column label="类型" width="110">
          <template #default="{ row }">
            <el-tag :type="row.type === 'NEW_BUILD' ? 'warning' : row.type === 'EMERGENCY' ? 'danger' : ''" size="small" effect="plain">{{ typeText(row.type) }}</el-tag>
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
          <template #default="{ row }">
            <span :class="{'text-muted': !row.assignee}">{{ row.assignee?.realName || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="140">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click.stop="$router.push(`/tickets/${row.id}`)">详情</el-button>
            <el-dropdown v-if="userStore.isManager" @command="(cmd: string) => handleAction(cmd, row)" trigger="click">
              <el-button size="small" link @click.stop>更多<el-icon><ArrowDown /></el-icon></el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="row.status === 'PENDING'" command="assign">指派</el-dropdown-item>
                  <el-dropdown-item v-if="row.status !== 'CLOSED'" command="close">关闭工单</el-dropdown-item>
                  <el-dropdown-item v-if="['COMPLETED','CLOSED'].includes(row.status)" command="reopen">重开</el-dropdown-item>
                  <el-dropdown-item v-if="canDelete" command="delete" divided style="color: #f56c6c">删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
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
    <el-dialog v-model="dispatchVisible" title="⚡ 智能派单" width="680px" :close-on-click-modal="false" class="dispatch-dialog">
      <div v-if="!dispatchResult">
        <div class="dispatch-strategy">
          <div class="strategy-title">🤖 智能分配策略</div>
          <div class="strategy-desc">根据各区域工单数量，按技术员当前工作量均衡分配。优先分配紧急工单，同区域工单尽量分配给同一技术员。</div>
        </div>

        <div class="dispatch-label">选择参与派单的技术员 <span class="dispatch-hint">（至少选1人）</span></div>
        <div class="tech-grid">
          <div
            v-for="tech in technicians" :key="tech.id"
            @click="toggleDispatchTech(tech.id)"
            class="tech-card"
            :class="{'tech-card-selected': dispatchSelected.includes(tech.id)}"
          >
            <div class="tech-card-inner">
              <div class="tech-checkbox" :class="{'tech-checkbox-checked': dispatchSelected.includes(tech.id)}">
                <span v-if="dispatchSelected.includes(tech.id)">✓</span>
              </div>
              <span class="tech-name">{{ tech.realName }}</span>
              <el-tag size="small" type="info" class="tech-count">{{ tech.activeTickets || 0 }} 单</el-tag>
            </div>
          </div>
        </div>

        <div v-if="dispatchSelected.length > 0" class="dispatch-summary">
          <el-icon><CircleCheck /></el-icon>
          已选 {{ dispatchSelected.length }} 人 · 待分配工单将按工作量均衡分配
        </div>
      </div>

      <div v-else class="dispatch-result">
        <div class="result-icon">✅</div>
        <div class="result-title">派单完成</div>
        <div class="result-sub">共 {{ dispatchResult.total }} 个工单，成功分配 {{ dispatchResult.assigned }} 个</div>

        <div class="result-grid">
          <div v-for="(info, id) in dispatchResult.byAssignee" :key="id" class="result-card">
            <div class="result-count">{{ info.count }}</div>
            <div class="result-name">{{ info.name }}</div>
          </div>
        </div>

        <div v-if="dispatchResult.byRegion" class="result-regions">
          <div class="regions-title">按区域</div>
          <div class="region-tags">
            <el-tag v-for="(count, region) in dispatchResult.byRegion" :key="region" effect="plain">{{ region }}: {{ count }} 个</el-tag>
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

    <!-- 智能导入弹窗 -->
    <el-dialog v-model="showSmartImport" title="📤 智能导入工单" width="600px" :close-on-click-modal="false">
      <div class="import-tip">
        <div class="import-tip-title">📋 支持任意格式</div>
        <div class="import-tip-desc">
          拖入 <b>CSV / Excel</b> 文件自动解析导入，拖入 <b>图片</b> 自动 OCR 识别。<br/>
          表格必填: <code>标题</code> | 可选: <code>设备编号/名称</code> <code>类型</code> <code>优先级</code> <code>描述</code> <code>负责人</code>
        </div>
      </div>
      <el-upload
        drag
        :auto-upload="false"
        :limit="1"
        accept=".csv,.xls,.xlsx,image/*"
        :on-change="onSmartImportFile"
        :file-list="smartImportFileList"
      >
        <el-icon size="40"><Upload /></el-icon>
        <div>拖拽或点击选择文件（表格或图片）</div>
        <template #tip>
          <div style="font-size:12px; color:#909399; margin-top:8px">支持 .csv .xls .xlsx 及图片格式，自动识别</div>
        </template>
      </el-upload>

      <!-- OCR 识别结果预览 -->
      <div v-if="smartOcrResult" style="margin-top: 16px">
        <div style="display:flex;gap:16px;margin-bottom:12px">
          <div style="flex:1">
            <div style="font-weight:600;margin-bottom:4px">📊 识别结果</div>
            <div style="font-size:13px;color:#64748b">
              共识别 <b>{{ smartOcrResult.totalDevices }}</b> 台设备，
              其中 <b style="color:#ef4444">{{ smartOcrResult.faultDevices }}</b> 台标记故障
            </div>
          </div>
          <el-button size="small" @click="smartOcrResult=null;smartImportFileList=[];smartImportFile=null">重新上传</el-button>
        </div>
        <el-table :data="smartOcrResult.devices" border size="small" max-height="300" @selection-change="onSmartOcrSelectionChange" style="width:100%">
          <el-table-column type="selection" width="40" />
          <el-table-column label="设备名称" prop="name" min-width="180" show-overflow-tooltip />
          <el-table-column label="编号" prop="deviceNo" width="80" />
          <el-table-column label="状态" width="80">
            <template #default="{row}">
              <el-tag v-if="row.isFault" type="danger" size="small" effect="dark">故障</el-tag>
              <el-tag v-else type="success" size="small">正常</el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:13px;color:#64748b">已选 {{ smartOcrSelected.length }} 台</span>
          <div>
            <el-button @click="showSmartImport=false;smartOcrResult=null">取消</el-button>
            <el-button type="primary" @click="handleSmartOcrCreate" :loading="smartImporting" :disabled="smartOcrSelected.length===0">
              {{ smartImporting ? '创建中...' : '创建 ' + smartOcrSelected.length + ' 个工单' }}
            </el-button>
          </div>
        </div>
      </div>

      <!-- 表格导入结果 -->
      <div v-if="importResult" class="import-result" :class="importResult.failed > 0 ? 'import-result-warn' : 'import-result-ok'">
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
        <el-button @click="showSmartImport=false; importResult=null; smartOcrResult=null">关闭</el-button>
        <el-button v-if="!importResult && !smartOcrResult" type="primary" @click="handleSmartImport" :loading="smartImporting">开始导入</el-button>
        <el-button v-else-if="importResult" type="primary" @click="importResult=null; smartImportFile=null; smartImportFileList=[]">继续导入</el-button>
      </template>
    </el-dialog>

    <!-- 关闭工单弹窗 -->    <!-- 关闭工单弹窗 -->
    <el-dialog v-model="closeDialogVisible" title="关闭工单" width="480px">
      <div style="margin-bottom:16px">
        <div style="font-weight:600;margin-bottom:8px">处理方案</div>
        <el-select v-model="closeSolution" placeholder="选择处理方案" style="width:100%" clearable filterable allow-create>
          <el-option-group v-for="group in solutionGroups" :key="group.label" :label="group.label">
            <el-option v-for="s in group.options" :key="s.name" :label="s.name" :value="s.name" />
          </el-option-group>
        </el-select>
      </div>
      <template #footer>
        <el-button @click="closeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmClose" :disabled="!closeSolution">确认关闭</el-button>
      </template>
    </el-dialog>

    <!-- 图片识别导入弹窗 -->
    <el-dialog v-model="showImageImport" title="📸 图片识别导入工单" width="900px" :close-on-click-modal="false">
      <div v-if="!ocrResult">
        <div class="import-tip">
          <div class="import-tip-title">📸 上传监控截图</div>
          <div class="import-tip-desc">支持从监控平台导出的设备状态截图，自动识别设备编号、故障状态等信息。<br/>识别后可预览并选择性创建工单。</div>
        </div>
        <el-upload drag :auto-upload="false" :limit="1" accept="image/*" :on-change="onOcrFileChange" :file-list="ocrFileList" style="margin-top:16px">
          <el-icon style="font-size:48px;color:#c0c4cc"><Camera /></el-icon>
          <div style="margin-top:8px">拖拽或点击上传监控截图</div>
        </el-upload>
        <div style="margin-top:16px;text-align:right">
          <el-button @click="showImageImport=false">取消</el-button>
          <el-button type="primary" @click="handleOcrRecognize" :loading="ocrLoading">
            {{ ocrLoading ? '识别中...' : '开始识别' }}
          </el-button>
        </div>
      </div>

      <div v-else>
        <div style="display:flex;gap:16px;margin-bottom:16px">
          <div style="flex:1">
            <div style="font-weight:600;margin-bottom:8px">📊 识别结果</div>
            <div style="font-size:13px;color:#64748b">
              共识别 <b>{{ ocrResult.totalDevices }}</b> 台设备，
              其中 <b style="color:#ef4444">{{ ocrResult.faultDevices }}</b> 台标记故障
            </div>
          </div>
          <el-button size="small" @click="ocrResult=null;ocrFileList=[];ocrFile=null">重新上传</el-button>
        </div>

        <el-table :data="ocrResult.devices" border size="small" max-height="400" @selection-change="onOcrSelectionChange" style="width:100%">
          <el-table-column type="selection" width="40" />
          <el-table-column label="设备名称" prop="name" min-width="200" show-overflow-tooltip />
          <el-table-column label="编号" prop="deviceNo" width="80" />
          <el-table-column label="在线时长" prop="duration" width="120" />
          <el-table-column label="状态" width="80">
            <template #default="{row}">
              <el-tag v-if="row.isFault" type="danger" size="small" effect="dark">故障</el-tag>
              <el-tag v-else type="success" size="small">正常</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="备注" prop="remark" width="100" show-overflow-tooltip />
        </el-table>

        <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <span style="font-size:13px;color:#64748b">已选 {{ ocrSelected.length }} 台</span>
            <el-button size="small" style="margin-left:12px" @click="ocrSelected = ocrResult?.devices || []">全选</el-button>
            <el-button size="small" @click="ocrSelectFaults">只选故障</el-button>
          </div>
          <div>
            <el-button @click="showImageImport=false;ocrResult=null">取消</el-button>
            <el-button type="primary" @click="handleOcrCreateTickets" :loading="ocrCreating" :disabled="ocrSelected.length===0">
              {{ ocrCreating ? '创建中...' : '创建 ' + ocrSelected.length + ' 个工单' }}
            </el-button>
          </div>
        </div>
      </div>
    </el-dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ticketApi, userApi, categoryApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const userStore = useUserStore();
const solutionOptions = ref<any[]>([]);
const solutionGroups = computed(() => {
  const catMap: Record<string, string> = { link: '🔗 链路问题', power: '⚡ 电力问题', device: '📹 设备故障', other: '📋 其他' };
  const groups: Record<string, any[]> = {};
  solutionOptions.value.forEach((s: any) => {
    const cat = s.category || 'other';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(s);
  });
  return Object.entries(groups).map(([k, v]) => ({ label: catMap[k] || k, options: v }));
});

const canDelete = computed(() => {
  const u = userStore.user;
  return u && (u.username === 'admin' || u.username === 'zhangjun');
});
const loading = ref(false);
const showSmartImport = ref(false);
const smartImporting = ref(false);
const smartImportFileList = ref<any[]>([]);
let smartImportFile: File|null = null;
const smartOcrResult = ref<any>(null);
const smartOcrSelected = ref<any[]>([]);

// Legacy vars (kept for compatibility)
const showImport = ref(false);
const importing = ref(false);
const importResult = ref<any>(null);
const importFileList = ref<any[]>([]);
let importFile: File|null = null;

// 图片识别导入
const showImageImport = ref(false);
const ocrLoading = ref(false);
const ocrCreating = ref(false);
const ocrResult = ref<any>(null);
const ocrFileList = ref<any[]>([]);
let ocrFile: File|null = null;
const ocrSelected = ref<any[]>([]);

// 关闭工单弹窗
const closeDialogVisible = ref(false);
const closeSolution = ref('');
const closeTicketId = ref('');
const tickets = ref<any[]>([]);
const regions = ref<any[]>([]);
const allCategories = ref<any[]>([]);
const filteredCatOptions = computed(() => {
  if (!filters.regionId) return allCategories.value.filter((c: any) => c.level === 2);
  return allCategories.value.filter((c: any) => c.level === 2 && c.parentId === filters.regionId);
});
const filters = reactive({ status: '', type: '', priority: '', keyword: '', dateRange: null as any, regionId: '', categoryId: '' });
const activeQuick = ref('');
const quickDates = [
  { label: '今天', getRange: () => { const d = new Date(); const s = fmt(d); return [s, s]; } },
  { label: '昨天', getRange: () => { const d = new Date(); d.setDate(d.getDate()-1); const s = fmt(d); return [s, s]; } },
  { label: '本周', getRange: () => { const d = new Date(); const day = d.getDay() || 7; d.setDate(d.getDate()-day+1); return [fmt(d), fmt(new Date())]; } },
  { label: '上周', getRange: () => { const d = new Date(); const day = d.getDay() || 7; d.setDate(d.getDate()-day-6); const e = new Date(d); e.setDate(e.getDate()+6); return [fmt(d), fmt(e)]; } },
  { label: '本月', getRange: () => { const d = new Date(); d.setDate(1); return [fmt(d), fmt(new Date())]; } },
  { label: '上月', getRange: () => { const d = new Date(); d.setMonth(d.getMonth()-1); d.setDate(1); const e = new Date(d.getFullYear(), d.getMonth()+1, 0); return [fmt(d), fmt(e)]; } },
  { label: '近7天', getRange: () => { const d = new Date(); d.setDate(d.getDate()-6); return [fmt(d), fmt(new Date())]; } },
  { label: '近30天', getRange: () => { const d = new Date(); d.setDate(d.getDate()-29); return [fmt(d), fmt(new Date())]; } },
];
function fmt(d: Date) { return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function applyQuickDate(q: any) {
  if (activeQuick.value === q.label) { activeQuick.value = ''; filters.dateRange = null; }
  else { activeQuick.value = q.label; filters.dateRange = q.getRange(); }
  pagination.page = 1; loadData();
}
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
    if (filters.categoryId) params.categoryId = filters.categoryId;
    if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
    const res = await ticketApi.list(params);
    tickets.value = res.data.list;
    pagination.total = res.data.total;
  } finally { loading.value = false; }
}

function search() { pagination.page = 1; loadData(); }
function resetFilters() {
  Object.assign(filters, { status: '', type: '', priority: '', keyword: '', dateRange: null, regionId: '', categoryId: '' });
  activeQuick.value = '';
  pagination.page = 1;
  loadData();
}
function handleExport() {
  const params: any = { range: 'custom' };
  if (filters.status) params.status = filters.status;
  if (filters.type) params.type = filters.type;
  if (filters.priority) params.priority = filters.priority;
  if (filters.keyword) params.keyword = filters.keyword;
    if (filters.categoryId) params.categoryId = filters.categoryId;
  if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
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
    closeTicketId.value = row.id;
    closeSolution.value = '';
    closeDialogVisible.value = true;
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

function onSmartImportFile(f: any) {
  smartImportFile = f.raw;
  smartImportFileList.value = [f];
  importResult.value = null;
  smartOcrResult.value = null;
  smartOcrSelected.value = [];
}

function onSmartOcrSelectionChange(rows: any[]) {
  smartOcrSelected.value = rows;
}

async function handleSmartImport() {
  if (!smartImportFile) { ElMessage.warning('请选择文件'); return; }
  const name = smartImportFile.name.toLowerCase();
  const isImage = /\.(png|jpg|jpeg|bmp|gif)$/.test(name);

  if (isImage) {
    // OCR 流程
    smartImporting.value = true;
    const fd = new FormData(); fd.append('file', smartImportFile);
    try {
      const d = await ticketApi.imageImport(fd);
      if (d.code !== 0) { ElMessage.error(d.message || '识别失败'); return; }
      smartOcrResult.value = d.data;
      smartOcrSelected.value = d.data.devices || [];
      ElMessage.success('识别完成: ' + d.data.totalDevices + ' 台设备');
    } catch(e: any) { ElMessage.error('识别失败: ' + (e.message || '未知错误')); }
    finally { smartImporting.value = false; }
  } else {
    // 表格导入流程
    smartImporting.value = true;
    importResult.value = null;
    const fd = new FormData(); fd.append('file', smartImportFile);
    try {
      const d = await ticketApi.adaptiveImport(fd);
      if (d.code !== 0) { ElMessage.error(d.message || '导入失败'); return; }
      importResult.value = d.data;
      ElMessage.success(d.message);
      loadData();
    } catch(e: any) { ElMessage.error('导入失败: ' + (e.message || '未知错误')); }
    finally { smartImporting.value = false; }
  }
}

async function handleSmartOcrCreate() {
  if (smartOcrSelected.value.length === 0) { ElMessage.warning('请选择要创建工单的设备'); return; }
  smartImporting.value = true;
  try {
    const d = await ticketApi.ocrBatchCreate(smartOcrSelected.value);
    if (d.code !== 0) { ElMessage.error(d.message || '创建失败'); return; }
    const r = d.data;
    let msg = '创建完成: 成功 ' + r.success + ' 个';
    if (r.matched > 0) msg += '，匹配设备 ' + r.matched + ' 个';
    if (r.failed > 0) msg += '，失败 ' + r.failed + ' 个';
    ElMessage.success(msg);
    showSmartImport.value = false;
    smartOcrResult.value = null;
    smartImportFileList.value = [];
    smartImportFile = null;
    loadData();
  } catch(e: any) { ElMessage.error('创建失败: ' + (e.message || '未知错误')); }
  finally { smartImporting.value = false; }
}


function onOcrFileChange(f: any) {
  ocrFile = f.raw;
  ocrFileList.value = [f];
  ocrResult.value = null;
}

function onOcrSelectionChange(rows: any[]) {
  ocrSelected.value = rows;
}

function ocrSelectFaults() {
  ocrSelected.value = ocrResult.value?.devices?.filter((d: any) => d.isFault) || [];
}

async function confirmClose() {
  if (!closeSolution.value) { ElMessage.warning('请选择处理方案'); return; }
  try {
    await ticketApi.close(closeTicketId.value, closeSolution.value);
    ElMessage.success('已关闭');
    closeDialogVisible.value = false;
    loadData();
  } catch(e: any) { ElMessage.error('关闭失败: ' + (e.message || '未知错误')); }
}

async function handleOcrRecognize() {
  if (!ocrFile) { ElMessage.warning('请选择图片'); return; }
  ocrLoading.value = true;
  const fd = new FormData(); fd.append('file', ocrFile);
  try {
    const d = await ticketApi.imageImport(fd);
    if (d.code !== 0) { ElMessage.error(d.message || '识别失败'); return; }
    ocrResult.value = d.data;
    // Auto-select ALL devices (all need tickets)
    ocrSelected.value = d.data.devices || [];
    ElMessage.success(`识别完成: ${d.data.totalDevices} 台设备`);
  } catch(e: any) { ElMessage.error('识别失败: ' + (e.message || '未知错误')); }
  finally { ocrLoading.value = false; }
}

async function handleOcrCreateTickets() {
  if (ocrSelected.value.length === 0) { ElMessage.warning('请选择要创建工单的设备'); return; }
  ocrCreating.value = true;
  try {
    const d = await ticketApi.ocrBatchCreate(ocrSelected.value);
    if (d.code !== 0) { ElMessage.error(d.message || '创建失败'); return; }
    const r = d.data;
    let msg = `创建完成: 成功 ${r.success} 个`;
    if (r.matched > 0) msg += `，匹配设备 ${r.matched} 个`;
    if (r.failed > 0) msg += `，失败 ${r.failed} 个`;
    ElMessage.success(msg);
    // Show details if there are failures
    if (r.failed > 0) {
      const errors = r.results.filter((x: any) => x.status === 'failed').map((x: any) => `${x.deviceName}: ${x.error}`);
      ElMessageBox.alert(errors.join(String.fromCharCode(10)), '部分创建失败', { type: 'warning' });
    }
    showImageImport.value = false;
    ocrResult.value = null;
    ocrFileList.value = [];
    ocrFile = null;
    loadData();
  } catch(e: any) { ElMessage.error('创建失败: ' + (e.message || '未知错误')); }
  finally { ocrCreating.value = false; }
}


async function loadSolutions() { try { const r = await fetch('/api/solutions', { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } }); const d = await r.json(); solutionOptions.value = d.data || []; } catch {} }

onMounted(() => {
  const route = useRoute();
  if (route.query.status) filters.status = route.query.status as string;
  if (route.query.priority) filters.priority = route.query.priority as string;
  if (route.query.type) filters.type = route.query.type as string;
  loadData();
});
</script>

<style scoped>
.ticket-list-page { display: flex; flex-direction: column; gap: 16px; }

/* 筛选卡片 */
.filter-card { margin-bottom: 0; }
.filter-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px; }
.filter-row-actions { margin-top: 16px; padding-top: 16px; border-top: 1px solid #f0f0f0; }
.filter-group { display: flex; flex-direction: column; gap: 6px; }
.filter-label { font-size: 12px; color: #8c8c8c; font-weight: 500; }
.filter-actions { display: flex; gap: 8px; align-items: flex-end; }

/* 表格 */
.table-card { margin-top: 0; }
.ticket-no-cell { font-family: 'SF Mono', 'Fira Code', monospace; font-size: 13px; color: #8c8c8c; }
.text-muted { color: #bfbfbf; }
.pagination-wrap { margin-top: 16px; display: flex; justify-content: flex-end; }

/* 智能派单弹窗 */
.dispatch-strategy {
  margin-bottom: 20px; padding: 16px 20px;
  background: linear-gradient(135deg, #fff7e6, #fff1f0);
  border-radius: 12px; border: 1px solid #ffd591;
}
.strategy-title { font-weight: 600; color: #d46b08; margin-bottom: 8px; font-size: 15px; }
.strategy-desc { font-size: 13px; color: #8c6800; line-height: 1.6; }

.dispatch-label { font-weight: 600; color: #1a1a2e; margin-bottom: 12px; }
.dispatch-hint { color: #8c8c8c; font-weight: 400; font-size: 12px; }

.tech-grid { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
.tech-card {
  padding: 12px 20px; border-radius: 12px; cursor: pointer;
  border: 2px solid #e8e8e8; background: #fff; transition: all 0.2s;
}
.tech-card:hover { border-color: #91d5ff; background: #f0f9ff; }
.tech-card-selected { border-color: #1890ff; background: #e6f7ff; box-shadow: 0 4px 12px rgba(24, 144, 255, 0.15); }
.tech-card-inner { display: flex; align-items: center; gap: 10px; }
.tech-checkbox {
  width: 22px; height: 22px; border-radius: 6px; border: 2px solid #d9d9d9;
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: #fff; background: #fff; transition: all 0.2s;
}
.tech-checkbox-checked { background: #1890ff; border-color: #1890ff; }
.tech-name { font-weight: 600; color: #1a1a2e; }
.tech-count { margin-left: 2px; }

.dispatch-summary {
  display: flex; align-items: center; gap: 8px;
  padding: 14px 20px; background: #f6ffed; border-radius: 10px;
  border: 1px solid #b7eb8f; color: #389e0d; font-size: 14px;
}

/* 派单结果 */
.dispatch-result { text-align: center; padding: 20px 0; }
.result-icon { font-size: 48px; margin-bottom: 12px; }
.result-title { font-size: 20px; font-weight: 700; color: #1a1a2e; margin-bottom: 8px; }
.result-sub { color: #8c8c8c; margin-bottom: 20px; }
.result-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin: 16px 0; }
.result-card { padding: 16px; background: #f0f5ff; border-radius: 10px; text-align: center; }
.result-count { font-weight: 700; color: #1890ff; font-size: 20px; }
.result-name { font-size: 13px; color: #595959; margin-top: 4px; }
.result-regions { margin-top: 16px; text-align: left; }
.regions-title { font-size: 13px; font-weight: 600; color: #8c8c8c; margin-bottom: 8px; }
.region-tags { display: flex; gap: 8px; flex-wrap: wrap; }

/* 导入弹窗 */
.import-tip {
  margin-bottom: 16px; padding: 14px 18px;
  background: #f0f9ff; border-radius: 10px; border: 1px solid #bae6fd;
}
.import-tip-title { font-weight: 600; color: #0369a1; margin-bottom: 6px; }
.import-tip-desc { font-size: 13px; color: #64748b; line-height: 1.6; }
.import-result { margin-top: 16px; padding: 14px; border-radius: 10px; }
.import-result-warn { background: #fef3c7; border: 1px solid #fcd34d; }
.import-result-ok { background: #dcfce7; border: 1px solid #86efac; }

.image-ocr-preview { max-width: 100%; max-height: 300px; border-radius: 8px; margin-top: 12px; }

/* 快捷日期 */
.quick-dates { display: flex; gap: 2px; flex-wrap: nowrap; }
.quick-dates .el-button { font-size: 12px; padding: 4px 6px; color: #8c8c8c; }
.quick-dates .el-button:hover { color: #1890ff; }
.quick-dates .el-button--primary { color: #1890ff; font-weight: 600; }
</style>
