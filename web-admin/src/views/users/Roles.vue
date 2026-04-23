<template>
  <div>
    <!-- 顶部操作栏 -->
    <el-card style="margin-bottom: 16px">
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span style="color: #909399; font-size: 14px">勾选每个角色/权限组可使用的功能，管理员始终拥有全部权限</span>
        <div>
          <el-button @click="resetDefaults">恢复默认</el-button>
          <el-button type="primary" @click="saveAll" :loading="saving" :disabled="!dirty">保存权限</el-button>
        </div>
      </div>
    </el-card>

    <!-- 权限矩阵表格 -->
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="font-weight: 600">🔐 角色权限矩阵</span>
          <el-button type="primary" size="small" @click="addGroup">+ 新增权限组</el-button>
        </div>
      </template>

      <el-table :data="flatPermRows" v-loading="loading" size="small" stripe border row-key="key" style="width: 100%">
        <el-table-column label="功能分组" prop="group" width="110" fixed />
        <el-table-column label="功能" prop="label" width="130" fixed />
        <el-table-column label="管理员" width="75" align="center">
          <template #header><span style="font-size: 12px">管理员</span></template>
          <template #default><el-tag type="danger" size="small" effect="dark">始终有</el-tag></template>
        </el-table-column>
        <el-table-column label="主管" width="75" align="center">
          <template #header><span style="font-size: 12px">主管</span></template>
          <template #default="{ row }"><el-checkbox v-model="row.MANAGER" @change="dirty = true" /></template>
        </el-table-column>
        <el-table-column label="技术员" width="75" align="center">
          <template #header><span style="font-size: 12px">技术员</span></template>
          <template #default="{ row }"><el-checkbox v-model="row.TECHNICIAN" @change="dirty = true" /></template>
        </el-table-column>
        <el-table-column label="查看者" width="75" align="center">
          <template #header><span style="font-size: 12px">查看者</span></template>
          <template #default="{ row }"><el-checkbox v-model="row.VIEWER" @change="dirty = true" /></template>
        </el-table-column>
        <!-- 自定义权限组列 -->
        <el-table-column v-for="g in groups" :key="g.id" :width="100" align="center">
          <template #header>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 2px">
              <el-input v-model="g.name" size="small" style="width: 80px; text-align: center" @change="dirty = true" placeholder="组名" />
              <el-button size="small" text type="danger" @click="removeGroup(g)" style="font-size: 11px; padding: 0">删除</el-button>
            </div>
          </template>
          <template #default="{ row }"><el-checkbox v-model="row['g_' + g.id]" @change="dirty = true" /></template>
        </el-table-column>
        <el-table-column label="说明" prop="desc" min-width="180" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { permissionsApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const permMeta = [
  { group: '数据看板', items: [{ key: 'dashboard', label: '查看看板', desc: '查看首页统计数据和图表' }] },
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
  { group: '设备地图', items: [{ key: 'map', label: '查看地图', desc: '在地图上查看设备位置和状态' }] },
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
  { group: '报表中心', items: [{ key: 'reports', label: '查看报表', desc: '查看和导出各类统计报表' }] },
  { group: '员工管理', items: [
    { key: 'users', label: '查看员工', desc: '查看员工列表和详情' },
    { key: 'userCreate', label: '新增员工', desc: '创建新的员工账号' },
    { key: 'userDelete', label: '禁用员工', desc: '禁用/删除员工账号' },
  ]},
  { group: '系统', items: [{ key: 'logs', label: '操作日志', desc: '查看系统操作审计日志' }] },
];

const allPermKeys = permMeta.flatMap(g => g.items.map(i => i.key));

const loading = ref(false);
const saving = ref(false);
const dirty = ref(false);
const groups = ref<any[]>([]);
const flatPermRows = ref<any[]>([]);

function buildRows(perms: Record<string, string[]>, groupList: any[]) {
  return permMeta.flatMap(section =>
    section.items.map(item => {
      const row: any = {
        key: item.key, group: section.group, label: item.label, desc: item.desc,
        ADMIN: true,
        MANAGER: (perms[item.key] || []).includes('MANAGER'),
        TECHNICIAN: (perms[item.key] || []).includes('TECHNICIAN'),
        VIEWER: (perms[item.key] || []).includes('VIEWER'),
      };
      // Add group columns
      for (const g of groupList) {
        row['g_' + g.id] = !!(g.permissions && g.permissions[item.key]);
      }
      return row;
    })
  );
}

async function loadData() {
  loading.value = true;
  try {
    const [permRes, groupRes] = await Promise.all([
      permissionsApi.get(),
      permissionsApi.getGroups(),
    ]);
    groups.value = groupRes.data || [];
    flatPermRows.value = buildRows(permRes.data, groups.value);
    dirty.value = false;
  } finally { loading.value = false; }
}

function addGroup() {
  const id = 'new_' + Date.now().toString(36);
  groups.value.push({ id, name: '', description: '', permissions: {} });
  // Add column to each row
  for (const row of flatPermRows.value) {
    row['g_' + id] = false;
  }
  dirty.value = true;
}

function removeGroup(g: any) {
  ElMessageBox.confirm(`删除权限组「${g.name || '未命名'}」？`, '提示', { type: 'warning' }).then(() => {
    groups.value = groups.value.filter(x => x.id !== g.id);
    for (const row of flatPermRows.value) {
      delete row['g_' + g.id];
    }
    dirty.value = true;
  }).catch(() => {});
}

async function saveAll() {
  saving.value = true;
  try {
    // 1. Save role permissions
    const rolePerms: Record<string, string[]> = {};
    for (const row of flatPermRows.value) {
      rolePerms[row.key] = ['ADMIN'];
      if (row.MANAGER) rolePerms[row.key].push('MANAGER');
      if (row.TECHNICIAN) rolePerms[row.key].push('TECHNICIAN');
      if (row.VIEWER) rolePerms[row.key].push('VIEWER');
    }
    await permissionsApi.update(rolePerms);

    // 2. Save each permission group
    for (const g of groups.value) {
      if (!g.name) continue; // skip unnamed groups
      const perms: Record<string, boolean> = {};
      for (const row of flatPermRows.value) {
        if (row['g_' + g.id]) perms[row.key] = true;
      }
      if (g.id.startsWith('new_')) {
        await permissionsApi.createGroup({ name: g.name, description: g.description || '', permissions: perms });
      } else {
        await permissionsApi.updateGroup(g.id, { name: g.name, description: g.description || '', permissions: perms });
      }
    }

    ElMessage.success('权限已保存');
    dirty.value = false;
    await loadData(); // reload to get real IDs for new groups
  } catch(e: any) {
    ElMessage.error('保存失败: ' + (e.message || '未知错误'));
  } finally { saving.value = false; }
}

async function resetDefaults() {
  ElMessageBox.confirm('恢复为系统默认权限？', '提示', { type: 'warning' }).then(async () => {
    const res = await permissionsApi.defaults();
    flatPermRows.value = buildRows(res.data, groups.value);
    dirty.value = true;
  });
}

onMounted(() => { loadData(); });
</script>

<style scoped>
</style>
