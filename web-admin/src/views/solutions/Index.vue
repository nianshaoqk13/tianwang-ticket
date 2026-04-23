<template>
  <div class="solutions-page">
    <div class="page-header">
      <h2>📋 处理方案管理</h2>
      <el-button type="primary" @click="showAdd"><el-icon><Plus /></el-icon> 新增方案</el-button>
    </div>

    <el-card class="card-container" style="border-radius:16px">
      <div class="filter-bar" style="margin-bottom:16px;display:flex;gap:12px;flex-wrap:wrap">
        <el-select v-model="filterCategory" clearable placeholder="筛选分类" style="width:160px" @change="load">
          <el-option label="链路问题" value="link" />
          <el-option label="电力问题" value="power" />
          <el-option label="设备故障" value="device" />
          <el-option label="其他" value="other" />
        </el-select>
        <el-switch v-model="showDisabled" active-text="显示禁用" @change="load" />
      </div>
      <el-table :data="filtered" stripe style="width:100%" empty-text="暂无方案">
        <el-table-column prop="name" label="方案名称" min-width="200">
          <template #default="{ row }">
            <span :style="{ textDecoration: row.isActive ? 'none' : 'line-through', color: row.isActive ? '#1a1a2e' : '#bfbfbf' }">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="120">
          <template #default="{ row }">
            <el-tag :type="catType(row.category)" size="small">{{ catText(row.category) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
        <el-table-column prop="isActive" label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.isActive ? 'success' : 'info'" size="small">{{ row.isActive ? '启用' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="showEdit(row)">编辑</el-button>
            <el-button link :type="row.isActive ? 'warning' : 'success'" @click="toggleActive(row)">{{ row.isActive ? '禁用' : '启用' }}</el-button>
            <el-popconfirm title="确定删除？" @confirm="handleDelete(row.id)">
              <template #reference><el-button link type="danger">删除</el-button></template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editId ? '编辑方案' : '新增方案'" width="420px">
      <el-form label-width="80px">
        <el-form-item label="方案名称" required>
          <el-input v-model="form.name" placeholder="如：链路问题-已修复" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category" style="width:100%">
            <el-option label="链路问题" value="link" />
            <el-option label="电力问题" value="power" />
            <el-option label="设备故障" value="device" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sortOrder" :min="0" :max="999" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :disabled="!form.name?.trim()">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { solutionApi } from '@/api';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';

const all = ref<any[]>([]);
const filterCategory = ref('');
const showDisabled = ref(false);
const dialogVisible = ref(false);
const editId = ref('');
const form = ref({ name: '', category: 'link', sortOrder: 0 });

const catMap: Record<string, string> = { link: '链路问题', power: '电力问题', device: '设备故障', other: '其他' };
const catText = (c: string) => catMap[c] || c;
const catType = (c: string) => ({ link: 'danger', power: 'warning', device: '', other: 'info' }[c] || 'info') as any;

const filtered = computed(() => {
  let list = showDisabled.value ? all.value : all.value.filter(x => x.isActive);
  if (filterCategory.value) list = list.filter(x => x.category === filterCategory.value);
  return list;
});

async function load() {
  const res = await solutionApi.listAll();
  all.value = res.data || [];
}

function showAdd() {
  editId.value = '';
  form.value = { name: '', category: 'link', sortOrder: 0 };
  dialogVisible.value = true;
}

function showEdit(row: any) {
  editId.value = row.id;
  form.value = { name: row.name, category: row.category, sortOrder: row.sortOrder };
  dialogVisible.value = true;
}

async function handleSave() {
  if (editId.value) {
    await solutionApi.update(editId.value, form.value);
    ElMessage.success('已更新');
  } else {
    await solutionApi.create(form.value);
    ElMessage.success('已创建');
  }
  dialogVisible.value = false;
  load();
}

async function toggleActive(row: any) {
  await solutionApi.update(row.id, { isActive: !row.isActive });
  ElMessage.success(row.isActive ? '已禁用' : '已启用');
  load();
}

async function handleDelete(id: string) {
  await solutionApi.delete(id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
</script>

<style scoped>
.solutions-page { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-header h2 { margin: 0; font-size: 20px; color: #1a1a2e; }
</style>
