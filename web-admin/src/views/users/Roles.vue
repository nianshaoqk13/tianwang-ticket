<template>
  <div>
    <el-card class="card-container" style="margin-bottom: 16px">
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span style="color: #909399; font-size: 14px">管理系统角色和对应的操作权限</span>
        <el-button type="primary" @click="showCreate"><el-icon><Plus /></el-icon> 新建权限组</el-button>
      </div>
    </el-card>

    <el-row :gutter="16">
      <!-- 左侧：角色列表 -->
      <el-col :span="8">
        <el-card class="card-container">
          <template #header><span>角色列表</span></template>
          <el-menu :default-active="activeRole" @select="onRoleSelect">
            <el-menu-item v-for="role in roles" :key="role.value" :index="role.value">
              <el-tag :type="role.tagType" size="small" style="margin-right: 8px">{{ role.label }}</el-tag>
              <span>{{ role.label }}</span>
              <span style="margin-left: auto; color: #c0c4cc; font-size: 12px">{{ role.userCount }}人</span>
            </el-menu-item>
          </el-menu>
        </el-card>
      </el-col>

      <!-- 右侧：权限详情 -->
      <el-col :span="16">
        <el-card class="card-container" v-if="selectedRole">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <div>
                <el-tag :type="selectedRoleData.tagType" effect="dark">{{ selectedRoleData.label }}</el-tag>
                <span style="margin-left: 12px; color: #909399">{{ selectedRoleData.description }}</span>
              </div>
              <el-button type="primary" size="small" @click="savePermissions" :loading="saving">
                保存权限
              </el-button>
            </div>
          </template>

          <!-- 权限分组 -->
          <div v-for="group in permissionGroups" :key="group.key" class="perm-group">
            <div class="perm-group-header">
              <el-checkbox
                :model-value="isGroupAllChecked(group)"
                :indeterminate="isGroupIndeterminate(group)"
                @change="(val: boolean) => toggleGroup(group, val)"
              >
                <b>{{ group.label }}</b>
              </el-checkbox>
            </div>
            <div class="perm-group-items">
              <el-checkbox
                v-for="perm in group.permissions"
                :key="perm.key"
                v-model="perm.checked"
                :disabled="perm.disabled"
              >
                {{ perm.label }}
              </el-checkbox>
            </div>
          </div>
        </el-card>

        <el-card class="card-container" v-else>
          <el-empty description="请选择左侧角色查看权限" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 新建自定义角色弹窗 -->
    <el-dialog v-model="createVisible" title="新建权限组" width="500px">
      <el-form :model="newRole" label-width="80px">
        <el-form-item label="角色名称" required>
          <el-input v-model="newRole.label" placeholder="如：巡检组长" />
        </el-form-item>
        <el-form-item label="角色标识" required>
          <el-input v-model="newRole.value" placeholder="如：INSPECTOR_LEAD" style="text-transform: uppercase" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="newRole.description" type="textarea" :rows="2" placeholder="角色描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreateRole">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { userApi } from '@/api';
import { ElMessage } from 'element-plus';

const saving = ref(false);
const activeRole = ref('ADMIN');
const selectedRole = ref('ADMIN');
const createVisible = ref(false);

const newRole = reactive({ label: '', value: '', description: '' });

// 角色定义
const roles = ref([
  { value: 'ADMIN', label: '管理员', tagType: 'danger' as const, userCount: 0, description: '拥有系统全部权限' },
  { value: 'MANAGER', label: '主管', tagType: 'warning' as const, userCount: 0, description: '可管理工单、设备、查看员工' },
  { value: 'TECHNICIAN', label: '技术员', tagType: 'success' as const, userCount: 0, description: '处理分配给自己的工单' },
  { value: 'VIEWER', label: '查看者', tagType: 'info' as const, userCount: 0, description: '只能查看数据，无法操作' },
]);

const selectedRoleData = computed(() => roles.value.find(r => r.value === selectedRole.value) || roles.value[0]);

// 权限定义
interface PermItem { key: string; label: string; checked: boolean; disabled: boolean; }
interface PermGroup { key: string; label: string; permissions: PermItem[]; }

const permissionTemplates: { group: string; key: string; label: string; roles: string[] }[] = [
  // 工单管理
  { group: 'ticket', key: 'ticket.view', label: '查看工单', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'] },
  { group: 'ticket', key: 'ticket.create', label: '创建工单', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
  { group: 'ticket', key: 'ticket.edit', label: '编辑工单', roles: ['ADMIN', 'MANAGER'] },
  { group: 'ticket', key: 'ticket.assign', label: '指派工单', roles: ['ADMIN', 'MANAGER'] },
  { group: 'ticket', key: 'ticket.close', label: '关闭/重开工单', roles: ['ADMIN', 'MANAGER'] },
  { group: 'ticket', key: 'ticket.delete', label: '删除工单', roles: ['ADMIN'] },
  // 设备管理
  { group: 'device', key: 'device.view', label: '查看设备', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'] },
  { group: 'device', key: 'device.create', label: '新增设备', roles: ['ADMIN', 'MANAGER'] },
  { group: 'device', key: 'device.edit', label: '编辑设备', roles: ['ADMIN', 'MANAGER'] },
  { group: 'device', key: 'device.delete', label: '删除设备', roles: ['ADMIN'] },
  { group: 'device', key: 'device.map', label: '查看设备地图', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
  // 员工管理
  { group: 'user', key: 'user.view', label: '查看员工列表', roles: ['ADMIN', 'MANAGER'] },
  { group: 'user', key: 'user.create', label: '新增员工', roles: ['ADMIN'] },
  { group: 'user', key: 'user.edit', label: '编辑员工', roles: ['ADMIN'] },
  { group: 'user', key: 'user.delete', label: '删除/禁用员工', roles: ['ADMIN'] },
  { group: 'user', key: 'user.role', label: '管理权限组', roles: ['ADMIN'] },
  // 数据看板
  { group: 'dashboard', key: 'dashboard.view', label: '查看数据看板', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'] },
  { group: 'dashboard', key: 'dashboard.export', label: '导出报表', roles: ['ADMIN', 'MANAGER'] },
];

const permissionGroups = ref<PermGroup[]>([]);

function buildPermissions(roleValue: string) {
  const groups: Record<string, PermItem[]> = {};
  const groupLabels: Record<string, string> = {
    ticket: '工单管理', device: '设备管理', user: '员工管理', dashboard: '数据看板',
  };

  permissionTemplates.forEach(p => {
    if (!groups[p.group]) groups[p.group] = [];
    groups[p.group].push({
      key: p.key,
      label: p.label,
      checked: p.roles.includes(roleValue),
      disabled: roleValue === 'ADMIN', // 管理员权限不可关闭
    });
  });

  permissionGroups.value = Object.entries(groups).map(([key, perms]) => ({
    key, label: groupLabels[key] || key, permissions: perms,
  }));
}

function onRoleSelect(key: string) {
  selectedRole.value = key;
  activeRole.value = key;
  buildPermissions(key);
}

function isGroupAllChecked(group: PermGroup) {
  return group.permissions.every(p => p.checked);
}

function isGroupIndeterminate(group: PermGroup) {
  const checked = group.permissions.filter(p => p.checked).length;
  return checked > 0 && checked < group.permissions.length;
}

function toggleGroup(group: PermGroup, val: boolean) {
  group.permissions.forEach(p => {
    if (!p.disabled) p.checked = val;
  });
}

async function savePermissions() {
  saving.value = true;
  try {
    // 收集当前权限配置
    const permConfig: Record<string, string[]> = {};
    permissionGroups.value.forEach(g => {
      permConfig[g.key] = g.permissions.filter(p => p.checked).map(p => p.key);
    });

    // 这里可以调用后端 API 保存，目前先模拟
    // await roleApi.updatePermissions(selectedRole.value, permConfig);
    console.log('保存权限:', selectedRole.value, permConfig);

    ElMessage.success('权限保存成功');
  } finally { saving.value = false; }
}

function showCreate() {
  Object.assign(newRole, { label: '', value: '', description: '' });
  createVisible.value = true;
}

function handleCreateRole() {
  if (!newRole.label || !newRole.value) return ElMessage.warning('请填写角色名称和标识');
  roles.value.push({
    value: newRole.value.toUpperCase(),
    label: newRole.label,
    tagType: 'primary',
    userCount: 0,
    description: newRole.description,
  });
  createVisible.value = false;
  ElMessage.success('权限组创建成功');
  onRoleSelect(newRole.value.toUpperCase());
}

async function loadUserCounts() {
  try {
    // 加载各角色的用户数量
    const roleNames = ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'];
    for (const role of roleNames) {
      const res = await userApi.list({ role, pageSize: 1 });
      const r = roles.value.find(r => r.value === role);
      if (r) r.userCount = res.data.total;
    }
  } catch {
    // ignore
  }
}

onMounted(() => {
  buildPermissions('ADMIN');
  loadUserCounts();
});
</script>

<style scoped>
.perm-group {
  margin-bottom: 24px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;
}

.perm-group-header {
  background: #f5f7fa;
  padding: 12px 16px;
  border-bottom: 1px solid #ebeef5;
}

.perm-group-items {
  padding: 16px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.el-menu {
  border-right: none;
}

.el-menu-item {
  display: flex;
  align-items: center;
  height: 48px;
}
</style>
