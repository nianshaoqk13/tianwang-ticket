<template>
  <div>
    <el-card style="margin-bottom: 16px">
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span style="color: #909399; font-size: 14px">勾选每个角色可使用的功能，管理员始终拥有全部权限</span>
        <div>
          <el-button @click="resetDefaults">恢复默认</el-button>
          <el-button type="primary" @click="savePermissions" :loading="saving" :disabled="!dirty">保存权限</el-button>
        </div>
      </div>
    </el-card>

    <el-table :data="permRows" v-loading="loading" size="small" stripe border>
      <el-table-column label="功能模块" prop="label" width="180" fixed />
      <el-table-column label="管理员" width="90" align="center">
        <template #default><el-tag type="danger" size="small" effect="dark">始终有</el-tag></template>
      </el-table-column>
      <el-table-column label="主管" width="90" align="center">
        <template #default="{ row }"><el-checkbox v-model="row.MANAGER" @change="dirty = true" /></template>
      </el-table-column>
      <el-table-column label="技术员" width="90" align="center">
        <template #default="{ row }"><el-checkbox v-model="row.TECHNICIAN" @change="dirty = true" /></template>
      </el-table-column>
      <el-table-column label="查看者" width="90" align="center">
        <template #default="{ row }"><el-checkbox v-model="row.VIEWER" @change="dirty = true" /></template>
      </el-table-column>
      <el-table-column label="说明" prop="desc" />
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { permissionsApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const loading = ref(false);
const saving = ref(false);
const dirty = ref(false);

const permDefs = [
  { key: 'dashboard', label: '数据看板', desc: '查看首页统计数据和图表' },
  { key: 'tickets', label: '工单查看', desc: '查看工单列表和详情' },
  { key: 'ticketCreate', label: '创建工单', desc: '创建新的维修/维护工单' },
  { key: 'ticketAssign', label: '指派工单', desc: '将工单分配给技术员' },
  { key: 'ticketClose', label: '关闭工单', desc: '审核并关闭已完成的工单' },
  { key: 'ticketReopen', label: '重开工单', desc: '重新打开已关闭的工单' },
  { key: 'devices', label: '设备查看', desc: '查看设备列表和详情' },
  { key: 'deviceCreate', label: '新增设备', desc: '创建新的设备记录' },
  { key: 'deviceDelete', label: '删除设备', desc: '删除设备记录' },
  { key: 'deviceImport', label: 'CSV导入', desc: '通过CSV批量导入设备' },
  { key: 'map', label: '设备地图', desc: '在地图上查看设备位置' },
  { key: 'inventory', label: '库存管理', desc: '管理物料、入库出库' },
  { key: 'inventoryTransactions', label: '出入库记录', desc: '查看库存操作明细' },
  { key: 'inventoryOutbound', label: '出库操作', desc: '出库领用、调拨' },
  { key: 'inventoryTechnicianReq', label: '备件领用', desc: '技术员领用/退还备件' },
  { key: 'reports', label: '报表中心', desc: '查看和导出各类报表' },
  { key: 'users', label: '员工管理', desc: '查看员工列表' },
  { key: 'userCreate', label: '新增员工', desc: '创建新的员工账号' },
  { key: 'userDelete', label: '禁用员工', desc: '禁用/删除员工账号' },
  { key: 'logs', label: '操作日志', desc: '查看系统操作审计日志' },
];

interface PermRow { key: string; label: string; desc: string; ADMIN: boolean; MANAGER: boolean; TECHNICIAN: boolean; VIEWER: boolean; }
const permRows = ref<PermRow[]>([]);

function buildRows(perms: Record<string, string[]>) {
  return permDefs.map(d => ({
    ...d,
    ADMIN: true,
    MANAGER: (perms[d.key] || []).includes('MANAGER'),
    TECHNICIAN: (perms[d.key] || []).includes('TECHNICIAN'),
    VIEWER: (perms[d.key] || []).includes('VIEWER'),
  }));
}

async function loadPermissions() {
  loading.value = true;
  try {
    const res = await permissionsApi.get();
    permRows.value = buildRows(res.data);
    dirty.value = false;
  } finally { loading.value = false; }
}

async function savePermissions() {
  saving.value = true;
  try {
    const data: Record<string, string[]> = {};
    for (const row of permRows.value) {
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
    permRows.value = buildRows(res.data);
    dirty.value = true;
  });
}

onMounted(loadPermissions);
</script>
