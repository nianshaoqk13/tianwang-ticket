<template>
  <div>
    <!-- 顶部操作栏 -->
    <el-card style="margin-bottom: 16px">
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span style="color: #909399; font-size: 14px">勾选每个角色可使用的功能，管理员始终拥有全部权限</span>
        <div>
          <el-button @click="resetDefaults">恢复默认</el-button>
          <el-button type="primary" @click="savePermissions" :loading="saving" :disabled="!dirty">保存权限</el-button>
        </div>
      </div>
    </el-card>

    <!-- 权限矩阵表格 -->
    <el-card style="margin-bottom: 16px">
      <template #header><span style="font-weight: 600">🔐 角色权限矩阵</span></template>
      <el-table :data="flatPermRows" v-loading="loading" size="small" stripe border row-key="key">
        <el-table-column label="功能分组" prop="group" width="120" fixed />
        <el-table-column label="功能" prop="label" width="150" fixed />
        <el-table-column label="管理员" width="80" align="center">
          <template #default><el-tag type="danger" size="small" effect="dark">始终有</el-tag></template>
        </el-table-column>
        <el-table-column label="主管" width="80" align="center">
          <template #default="{ row }"><el-checkbox v-model="row.MANAGER" @change="dirty = true" /></template>
        </el-table-column>
        <el-table-column label="技术员" width="80" align="center">
          <template #default="{ row }"><el-checkbox v-model="row.TECHNICIAN" @change="dirty = true" /></template>
        </el-table-column>
        <el-table-column label="查看者" width="80" align="center">
          <template #default="{ row }"><el-checkbox v-model="row.VIEWER" @change="dirty = true" /></template>
        </el-table-column>
        <el-table-column label="说明" prop="desc" min-width="200" />
      </el-table>
    </el-card>

    <!-- 自定义权限组 -->
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="font-weight: 600">👥 自定义权限组</span>
          <el-button type="primary" size="small" @click="showGroupDialog()">新建权限组</el-button>
        </div>
      </template>

      <el-empty v-if="groups.length === 0" description="暂无自定义权限组，点击上方按钮创建" />

      <div v-else class="group-grid">
        <el-card v-for="group in groups" :key="group.id" class="group-card" shadow="hover">
          <div class="group-header">
            <div>
              <div class="group-name">{{ group.name }}</div>
              <div class="group-desc">{{ group.description || '无说明' }}</div>
            </div>
            <div class="group-actions">
              <el-button size="small" text type="primary" @click="showGroupDialog(group)">编辑</el-button>
              <el-button size="small" text type="danger" @click="deleteGroup(group)">删除</el-button>
            </div>
          </div>
          <div class="group-perms">
            <el-tag v-for="key in getGroupPermKeys(group)" :key="key" size="small" type="info" style="margin: 2px">{{ key }}</el-tag>
            <span v-if="getGroupPermKeys(group).length === 0" style="color: #c0c4cc; font-size: 12px">无权限</span>
          </div>
        </el-card>
      </div>
    </el-card>

    <!-- 新建/编辑权限组对话框 -->
    <el-dialog v-model="groupDialogVisible" :title="editingGroup ? '编辑权限组' : '新建权限组'" width="700px" destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="groupForm.name" placeholder="如：区域主管、仓库管理员" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="groupForm.description" placeholder="可选" />
        </el-form-item>
        <el-form-item label="权限">
          <div style="width: 100%">
            <div v-for="section in permMeta" :key="section.group" class="perm-section">
              <div class="perm-section-title">{{ section.group }}</div>
              <div class="perm-section-items">
                <el-checkbox
                  v-for="item in section.items"
                  :key="item.key"
                  v-model="groupForm.permissions[item.key]"
                  :label="item.label"
                >{{ item.label }}<span class="perm-item-desc">{{ item.desc }}</span></el-checkbox>
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="groupDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveGroup" :loading="groupSaving">{{ editingGroup ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { permissionsApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

// ===== 权限定义（完整版，按分组） =====
const permMeta = [
  { group: '数据看板', items: [
    { key: 'dashboard', label: '查看看板', desc: '查看首页统计数据和图表' },
  ]},
  { group: '工单管理', items: [
    { key: 'tickets', label: '查看工单', desc: '查看工单列表和详情' },
    { key: 'ticketCreate', label: '创建工单', desc: '创建新的维修/维护工单' },
    { key: 'ticketAssign', label: '指派工单', desc: '将工单分配给技术员' },
    { key: 'ticketClose', label: '关闭工单', desc: '审核并关闭已完成的工单' },
    { key: 'ticketReopen', label: '重开工单', desc: '重新打开已关闭的工单' },
  ]},
  { group: '设备管理', items: [
    { key: 'devices', label: '查看设备', desc: '查看设备列表和详情' },
    { key: 'deviceCreate', label: '新增设备', desc: '创建新的设备记录' },
    { key: 'deviceDelete', label: '删除设备', desc: '删除设备记录' },
    { key: 'deviceImport', label: 'CSV导入', desc: '通过CSV批量导入设备' },
    { key: 'deviceCategories', label: '设备分类', desc: '管理设备区域和项目分类' },
  ]},
  { group: '设备地图', items: [
    { key: 'map', label: '查看地图', desc: '在地图上查看设备位置和状态' },
  ]},
  { group: '库存管理', items: [
    { key: 'inventory', label: '物料管理', desc: '管理物料清单和库存' },
    { key: 'inventoryTransactions', label: '出入库记录', desc: '查看库存操作明细' },
    { key: 'inventoryOutbound', label: '出库操作', desc: '出库领用、调拨出库' },
    { key: 'inventoryTransfer', label: '调拨管理', desc: '物料调拨和审批' },
    { key: 'inventoryStocktaking', label: '库存盘点', desc: '执行库存盘点和差异调整' },
    { key: 'inventoryRequisition', label: '领用审批', desc: '审批技术员的备件领用申请' },
    { key: 'inventoryTechnicianReq', label: '备件领用', desc: '技术员领用/退还备件' },
  ]},
  { group: '报销管理', items: [
    { key: 'expenses', label: '查看报销', desc: '查看报销单列表和详情' },
    { key: 'expenseCreate', label: '创建报销', desc: '创建新的报销申请' },
    { key: 'expenseApprove', label: '审批报销', desc: '审批报销单（批准/拒绝）' },
  ]},
  { group: '报表中心', items: [
    { key: 'reports', label: '查看报表', desc: '查看和导出各类统计报表' },
  ]},
  { group: '员工管理', items: [
    { key: 'users', label: '查看员工', desc: '查看员工列表和详情' },
    { key: 'userCreate', label: '新增员工', desc: '创建新的员工账号' },
    { key: 'userDelete', label: '禁用员工', desc: '禁用/删除员工账号' },
  ]},
  { group: '系统', items: [
    { key: 'logs', label: '操作日志', desc: '查看系统操作审计日志' },
  ]},
];

const allPermKeys = permMeta.flatMap(g => g.items.map(i => i.key));

// ===== 角色权限矩阵 =====
const loading = ref(false);
const saving = ref(false);
const dirty = ref(false);

interface PermRow { key: string; group: string; label: string; desc: string; ADMIN: boolean; MANAGER: boolean; TECHNICIAN: boolean; VIEWER: boolean; }
const flatPermRows = ref<PermRow[]>([]);

function buildRows(perms: Record<string, string[]>) {
  return permMeta.flatMap(section =>
    section.items.map(item => ({
      key: item.key,
      group: section.group,
      label: item.label,
      desc: item.desc,
      ADMIN: true,
      MANAGER: (perms[item.key] || []).includes('MANAGER'),
      TECHNICIAN: (perms[item.key] || []).includes('TECHNICIAN'),
      VIEWER: (perms[item.key] || []).includes('VIEWER'),
    }))
  );
}

async function loadPermissions() {
  loading.value = true;
  try {
    const res = await permissionsApi.get();
    flatPermRows.value = buildRows(res.data);
    dirty.value = false;
  } finally { loading.value = false; }
}

async function savePermissions() {
  saving.value = true;
  try {
    const data: Record<string, string[]> = {};
    for (const row of flatPermRows.value) {
      data[row.key] = ['ADMIN'];
      if (row.MANAGER) data[row.key].push('MANAGER');
      if (row.TECHNICIAN) data[row.key].push('TECHNICIAN');
      if (row.VIEWER) data[row.key].push('VIEWER');
    }
    await permissionsApi.update(data);
    ElMessage.success('权限已保存');
    dirty.value = false;
  } catch(e) {} finally { saving.value = false; }
}

async function resetDefaults() {
  ElMessageBox.confirm('恢复为系统默认权限？', '提示', { type: 'warning' }).then(async () => {
    const res = await permissionsApi.defaults();
    flatPermRows.value = buildRows(res.data);
    dirty.value = true;
  });
}

// ===== 自定义权限组 =====
const groups = ref<any[]>([]);
const groupDialogVisible = ref(false);
const groupSaving = ref(false);
const editingGroup = ref<any>(null);
const groupForm = ref({ name: '', description: '', permissions: {} as Record<string, boolean> });

async function loadGroups() {
  try {
    const res = await permissionsApi.getGroups();
    groups.value = res.data || [];
  } catch(e) { groups.value = []; }
}

function getGroupPermKeys(group: any): string[] {
  return allPermKeys.filter(k => group.permissions && group.permissions[k]);
}

function showGroupDialog(group?: any) {
  editingGroup.value = group || null;
  if (group) {
    groupForm.value = {
      name: group.name,
      description: group.description || '',
      permissions: { ...group.permissions },
    };
  } else {
    groupForm.value = { name: '', description: '', permissions: {} };
  }
  groupDialogVisible.value = true;
}

async function saveGroup() {
  if (!groupForm.value.name) { ElMessage.warning('请输入权限组名称'); return; }
  groupSaving.value = true;
  try {
    if (editingGroup.value) {
      await permissionsApi.updateGroup(editingGroup.value.id, groupForm.value);
      ElMessage.success('权限组已更新');
    } else {
      await permissionsApi.createGroup(groupForm.value);
      ElMessage.success('权限组已创建');
    }
    groupDialogVisible.value = false;
    await loadGroups();
  } catch(e) {} finally { groupSaving.value = false; }
}

async function deleteGroup(group: any) {
  await ElMessageBox.confirm(`删除权限组「${group.name}」？`, '提示', { type: 'warning' });
  await permissionsApi.deleteGroup(group.id);
  ElMessage.success('已删除');
  await loadGroups();
}

onMounted(() => { loadPermissions(); loadGroups(); });
</script>

<style scoped>
.group-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
.group-card { border-radius: 12px; }
.group-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
.group-name { font-size: 16px; font-weight: 600; color: #1a1a2e; }
.group-desc { font-size: 13px; color: #909399; margin-top: 4px; }
.group-actions { display: flex; gap: 4px; }
.group-perms { display: flex; flex-wrap: wrap; gap: 2px; }
.perm-section { margin-bottom: 16px; }
.perm-section-title { font-size: 14px; font-weight: 600; color: #1a1a2e; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1px solid #f0f0f0; }
.perm-section-items { display: flex; flex-direction: column; gap: 8px; }
.perm-item-desc { color: #909399; font-size: 12px; margin-left: 8px; }
</style>
