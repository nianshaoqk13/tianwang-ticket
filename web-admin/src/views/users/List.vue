<template>
  <div>
    <!-- 搜索筛选 -->
    <el-card class="card-container" style="margin-bottom: 16px">
      <el-form :inline="true">
        <el-form-item label="角色">
          <el-select v-model="filters.role" clearable placeholder="全部" style="width: 130px">
            <el-option label="管理员" value="ADMIN" />
            <el-option label="主管" value="MANAGER" />
            <el-option label="技术员" value="TECHNICIAN" />
            <el-option label="查看者" value="VIEWER" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.isActive" clearable placeholder="全部" style="width: 100px">
            <el-option label="正常" :value="true" />
            <el-option label="已禁用" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-input v-model="filters.keyword" placeholder="姓名/用户名/手机" clearable @keyup.enter="loadData" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
        <el-form-item style="float: right">
          <el-button type="primary" @click="showCreate"><el-icon><Plus /></el-icon> 新增员工</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 员工表格 -->
    <el-card class="card-container">
      <el-table :data="users" v-loading="loading" empty-text="暂无用户数据" stripe>
        <el-table-column label="用户名" prop="username" width="140">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 8px">
              <el-avatar :size="28">{{ row.realName?.charAt(0) }}</el-avatar>
              <b>{{ row.username }}</b>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="姓名" prop="realName" width="100" />
        <el-table-column label="权限组" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.permissionGroup && getGroupName(row.permissionGroup)" size="small" type="warning" effect="plain">{{ getGroupName(row.permissionGroup) }}</el-tag>
            <span v-else style="color: #c0c4cc; font-size: 12px">默认</span>
          </template>
        </el-table-column>
        <el-table-column label="所属分组" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.teamId && getTeamName(row.teamId)" size="small" type="primary" effect="plain">{{ getTeamName(row.teamId) }}</el-tag>
            <span v-else style="color: #c0c4cc; font-size: 12px">未分组</span>
          </template>
        </el-table-column>
        <el-table-column label="角色" prop="role" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.permissionGroup && getGroupName(row.permissionGroup)" size="small" type="warning" effect="plain">{{ getGroupName(row.permissionGroup) }}</el-tag>
            <el-tag v-else :type="roleType(row.role)" size="small" effect="dark">{{ roleText(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="管理区域" min-width="180">
          <template #default="{ row }">
            <template v-if="row.managedCategoryIds">
              <el-tag v-for="cid in row.managedCategoryIds.split(',')" :key="cid" size="small" effect="plain" style="margin: 2px" v-if="cid">
                {{ getCategoryName(cid) }}
              </el-tag>
            </template>
            <span v-else style="color: #c0c4cc; font-size: 12px">全部</span>
          </template>
        </el-table-column>
        <el-table-column label="手机号" prop="phone" width="130" />
        <el-table-column label="部门" prop="department" width="120" />
        <el-table-column label="状态" prop="isActive" width="80">
          <template #default="{ row }">
            <el-tag :type="row.isActive ? 'success' : 'danger'" size="small" effect="plain">
              {{ row.isActive ? '正常' : '已禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="工单数" width="80">
          <template #default="{ row }">{{ row._count?.assignedTickets || 0 }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="showEdit(row)">
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
            <el-button size="small" :type="row.isActive ? 'warning' : 'success'" @click="toggleActive(row)">
              {{ row.isActive ? '禁用' : '启用' }}
            </el-button>
            <el-popconfirm title="确认删除该员工？此操作不可恢复" @confirm="handleDelete(row)">
              <template #reference>
                <el-button size="small" type="danger"><el-icon><Delete /></el-icon></el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @change="loadData"
        />
      </div>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="modalVisible"
      :title="isEdit ? '编辑员工' : '新增员工'"
      width="640px"
      :close-on-click-modal="false"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="90px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="form.username" :disabled="isEdit" placeholder="登录用户名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="姓名" prop="realName">
              <el-input v-model="form.realName" placeholder="真实姓名" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item :label="isEdit ? '重置密码' : '密码'" :prop="isEdit ? '' : 'password'">
              <el-input v-model="form.password" type="password" show-password :placeholder="isEdit ? '留空则不修改' : '请设置密码'" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手机号">
              <el-input v-model="form.phone" placeholder="手机号" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="角色" prop="role">
              <el-select v-model="form.role" style="width: 100%" @change="onRoleChange">
                <el-option-group label="系统角色">
                  <el-option label="管理员" value="ADMIN" />
                  <el-option label="主管" value="MANAGER" />
                  <el-option label="技术员" value="TECHNICIAN" />
                  <el-option label="查看者" value="VIEWER" />
                </el-option-group>
                <el-option-group v-if="permGroups.length > 0" label="自定义权限组">
                  <el-option v-for="g in permGroups" :key="g.id" :label="g.name" :value="'group:' + g.id" />
                </el-option-group>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="部门">
              <el-input v-model="form.department" placeholder="所属部门" />
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 所属分组 -->
        <el-form-item label="所属分组">
          <el-select v-model="form.teamId" clearable placeholder="不加入任何分组" style="width: 100%">
            <el-option v-for="t in teamsList" :key="t.id" :label="t.name + (t.leader ? ' (组长: ' + (t.leader.realName || t.leader.username) + ')' : '')" :value="t.id" />
          </el-select>
          <div style="font-size: 12px; color: #909399; margin-top: 4px">分组决定工单共享范围：组员可查看和操作组长的工单</div>
        </el-form-item>

        <!-- 管理区域/项目 -->
        <el-form-item label="管理区域">
          <el-select v-model="form.managedCategoryIds" multiple clearable collapse-tags collapse-tags-tooltip placeholder="不选则管理全部区域" style="width: 100%">
            <el-option-group label="区域">
              <el-option v-for="cat in allCategories" :key="cat.id" :label="cat.name" :value="cat.id" />
            </el-option-group>
            <el-option-group v-if="allChildCategories.length > 0" label="项目">
              <el-option v-for="cat in allChildCategories" :key="cat.id" :label="cat.parentName + ' / ' + cat.name" :value="cat.id" />
            </el-option-group>
          </el-select>
          <div style="font-size: 12px; color: #909399; margin-top: 4px">不选则可管理全部区域，选中后仅管理指定区域/项目</div>
        </el-form-item>

        <el-form-item label="链路确认" v-if="form.role === 'TECHNICIAN' || form.role === 'MANAGER'">
          <el-switch v-model="form.canConfirmLink" />
          <span style="font-size: 12px; color: #909399; margin-left: 8px">允许确认链路恢复</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { userApi, categoryApi, permissionsApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const userStore = useUserStore();
const loading = ref(false);
const saving = ref(false);
const users = ref<any[]>([]);
const modalVisible = ref(false);
const isEdit = ref(false);
const formRef = ref();
const permGroups = ref<any[]>([]);
const allCategories = ref<any[]>([]);
const allChildCategories = ref<any[]>([]);
const teamsList = ref<any[]>([]);
let editId = '';

const filters = reactive({ role: '', isActive: undefined as boolean | undefined, keyword: '' });
const pagination = reactive({ page: 1, pageSize: 20, total: 0 });
const form = reactive({
  username: '', password: '', realName: '', phone: '',
  role: 'TECHNICIAN', department: '',
  managedCategoryIds: [] as string[],
  canConfirmLink: false,
  teamId: '' as string,
});

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [{ required: true, message: '请设置密码', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
};

const roleType = (r: string) => ({ ADMIN: 'danger', MANAGER: 'warning', TECHNICIAN: 'success', VIEWER: 'info' }[r] || '');
const getGroupName = (id: string) => { const g = permGroups.value.find((g: any) => g.id === id); return g ? g.name : ''; };
const getTeamName = (id: string) => { const t = teamsList.value.find((t: any) => t.id === id); return t ? t.name : ''; };
const roleText = (r: string) => ({ ADMIN: '管理员', MANAGER: '主管', TECHNICIAN: '技术员', VIEWER: '查看者' }[r] || r);

function getCategoryName(id: string) {
  const cat = allCategories.value.find(c => c.id === id);
  if (cat) return cat.name;
  const child = allChildCategories.value.find(c => c.id === id);
  if (child) return child.parentName + '/' + child.name;
  return id.slice(0, 8);
}

function onRoleChange() { /* unified role selector, no-op */ }

async function loadTeams() {
  try {
    const res = await userApi.getTeams();
    teamsList.value = (res.data.teams || []).filter((t: any) => t.id !== '__ungrouped__');
  } catch (e) { /* ignore */ }
}

async function loadData() {
  loading.value = true;
  try {
    const params: any = { page: pagination.page, pageSize: pagination.pageSize };
    if (filters.role) params.role = filters.role;
    if (filters.keyword) params.keyword = filters.keyword;
    if (filters.isActive !== undefined) params.isActive = filters.isActive;
    const res = await userApi.list(params);
    users.value = res.data.list;
    pagination.total = res.data.total;
  } finally { loading.value = false; }
}

function resetFilters() {
  Object.assign(filters, { role: '', isActive: undefined, keyword: '' });
  pagination.page = 1;
  loadData();
}

function showCreate() {
  isEdit.value = false;
  Object.assign(form, { username: '', password: '', realName: '', phone: '', role: 'TECHNICIAN', department: '', managedCategoryIds: [], canConfirmLink: false });
  formRef.value?.resetFields();
  modalVisible.value = true;
}

function showEdit(row: any) {
  isEdit.value = true;
  editId = row.id;
  const catIds = row.managedCategoryIds ? row.managedCategoryIds.split(',').filter(Boolean) : [];
  Object.assign(form, {
    username: row.username, password: '', realName: row.realName,
    phone: row.phone || '', role: row.permissionGroup ? 'group:' + row.permissionGroup : row.role, department: row.department || '',
    managedCategoryIds: catIds,
    canConfirmLink: row.canConfirmLink || false,
    teamId: row.teamId || '',
  });
  modalVisible.value = true;
}

async function handleSave() {
  if (!isEdit.value) {
    await formRef.value?.validate();
  } else {
    if (!form.username || !form.realName || !form.role) {
      return ElMessage.warning('请填写必填项');
    }
  }

  saving.value = true;
  try {
    const isGroup = form.role.startsWith('group:');
    const actualRole = isGroup ? 'TECHNICIAN' : form.role;
    const actualGroup = isGroup ? form.role.replace('group:', '') : null;
    const managedCategoryIdsStr = form.managedCategoryIds.length > 0 ? form.managedCategoryIds.join(',') : null;

    if (isEdit.value) {
      const data: any = { realName: form.realName, role: actualRole };
      if (form.phone) data.phone = form.phone;
      if (form.department) data.department = form.department;
      if (form.password) data.password = form.password;
      data.permissionGroup = actualGroup;
      data.managedCategoryIds = managedCategoryIdsStr;
      data.canConfirmLink = form.canConfirmLink || false;
      data.teamId = form.teamId || null;
      await userApi.update(editId, data);
      ElMessage.success('更新成功');
    } else {
      const data: any = { username: form.username, password: form.password, realName: form.realName, role: actualRole };
      if (form.phone) data.phone = form.phone;
      if (form.department) data.department = form.department;
      data.permissionGroup = actualGroup;
      data.managedCategoryIds = managedCategoryIdsStr;
      data.canConfirmLink = form.canConfirmLink || false;
      data.teamId = form.teamId || null;
      await userApi.create(data);
      ElMessage.success('创建成功');
    }
    modalVisible.value = false;
    loadData();
  } catch (err: any) {
    ElMessage.error(err?.message || '操作失败');
  } finally { saving.value = false; }
}

function toggleActive(row: any) {
  const action = row.isActive ? '禁用' : '启用';
  ElMessageBox.confirm(`确认${action}员工「${row.realName}」？`, '提示', { type: 'warning' }).then(async () => {
    await userApi.update(row.id, { isActive: !row.isActive });
    ElMessage.success(`已${action}`);
    loadData();
  });
}

async function handleDelete(row: any) {
  try {
    await userApi.delete(row.id);
    ElMessage.success('已删除');
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.response?.data?.message || '删除失败');
  }
}

async function loadGroups() {
  try {
    const res = await permissionsApi.getGroups();
    permGroups.value = res.data || [];
  } catch(e) {}
}

async function loadCategories() {
  try {
    const res = await categoryApi.regions();
    allCategories.value = res.data || [];
    // Load all child categories
    const children: any[] = [];
    for (const region of (res.data || [])) {
      if (region.children) {
        for (const child of region.children) {
          children.push({ ...child, parentName: region.name });
        }
      }
    }
    allChildCategories.value = children;
  } catch(e) {}
}

onMounted(() => { loadData(); loadGroups(); loadCategories(); });
</script>

<style scoped>
.card-container { margin-bottom: 0; }
</style>
