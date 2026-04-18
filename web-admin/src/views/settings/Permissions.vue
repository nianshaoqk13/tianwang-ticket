<template>
  <div>
    <el-alert title="权限配置说明" type="info" :closable="false" style="margin-bottom: 16px">
      勾选哪些角色可以访问对应功能。管理员始终拥有所有权限。
    </el-alert>

    <el-card v-loading="loading">
      <el-table :data="permissionRows" size="small" stripe>
        <el-table-column label="功能" prop="label" width="200" />
        <el-table-column label="管理员" width="90" align="center">
          <template #default><el-tag type="danger" size="small">始终有</el-tag></template>
        </el-table-column>
        <el-table-column label="主管" width="90" align="center">
          <template #default="{ row }">
            <el-checkbox v-model="row.MANAGER" :disabled="saving" @change="markDirty" />
          </template>
        </el-table-column>
        <el-table-column label="技术员" width="90" align="center">
          <template #default="{ row }">
            <el-checkbox v-model="row.TECHNICIAN" :disabled="saving" @change="markDirty" />
          </template>
        </el-table-column>
        <el-table-column label="查看者" width="90" align="center">
          <template #default="{ row }">
            <el-checkbox v-model="row.VIEWER" :disabled="saving" @change="markDirty" />
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 16px; display: flex; gap: 12px;">
        <el-button type="primary" @click="savePermissions" :loading="saving" :disabled="!dirty">保存修改</el-button>
        <el-button @click="loadPermissions">恢复当前</el-button>
        <el-button @click="resetDefaults">恢复默认</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { permissionsApi } from '@/api';
import { ElMessage } from 'element-plus';

const loading = ref(false);
const saving = ref(false);
const dirty = ref(false);
const rawPermissions = ref<Record<string, string[]>>({});

const roleLabels: Record<string, string> = {
  dashboard: '数据看板', tickets: '工单查看', ticketCreate: '创建工单',
  ticketAssign: '指派工单', ticketClose: '关闭工单', ticketReopen: '重开工单',
  devices: '设备查看', deviceCreate: '创建设备', deviceDelete: '删除设备', deviceImport: 'CSV导入设备',
  map: '设备地图', inventory: '库存管理', inventoryTransactions: '出入库记录',
  inventoryOutbound: '库存出库', inventoryTechnicianReq: '备件领用',
  reports: '报表中心', users: '员工管理', userCreate: '创建用户',
  userDelete: '删除用户', logs: '操作日志',
};

interface PermRow { key: string; label: string; ADMIN: boolean; MANAGER: boolean; TECHNICIAN: boolean; VIEWER: boolean; }
const permissionRows = ref<PermRow[]>([]);

function buildRows(perms: Record<string, string[]>) {
  return Object.entries(roleLabels).map(([key, label]) => ({
    key, label,
    ADMIN: true,
    MANAGER: (perms[key] || []).includes('MANAGER'),
    TECHNICIAN: (perms[key] || []).includes('TECHNICIAN'),
    VIEWER: (perms[key] || []).includes('VIEWER'),
  }));
}

const markDirty = () => { dirty.value = true; };

const loadPermissions = async () => {
  loading.value = true;
  try {
    const res = await permissionsApi.get();
    rawPermissions.value = res.data;
    permissionRows.value = buildRows(res.data);
    dirty.value = false;
  } finally { loading.value = false; }
};

const savePermissions = async () => {
  saving.value = true;
  try {
    const data: Record<string, string[]> = {};
    for (const row of permissionRows.value) {
      data[row.key] = ['ADMIN'];
      if (row.MANAGER) data[row.key].push('MANAGER');
      if (row.TECHNICIAN) data[row.key].push('TECHNICIAN');
      if (row.VIEWER) data[row.key].push('VIEWER');
    }
    await permissionsApi.update(data);
    ElMessage.success('权限配置已保存');
    dirty.value = false;
  } finally { saving.value = false; }
};

const resetDefaults = async () => {
  const res = await permissionsApi.defaults();
  rawPermissions.value = res.data;
  permissionRows.value = buildRows(res.data);
  dirty.value = true;
};

onMounted(loadPermissions);
</script>
