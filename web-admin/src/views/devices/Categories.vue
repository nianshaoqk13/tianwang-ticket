<template>
  <div>
    <el-row :gutter="16">
      <!-- 左侧：分类树 -->
      <el-col :span="10">
        <el-card class="card-container">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span>设备分类</span>
              <el-button type="primary" size="small" @click="showAddRegion">
                <el-icon><Plus /></el-icon> 新增区域
              </el-button>
            </div>
          </template>

          <el-tree
            :data="treeData"
            :props="{ label: 'name', children: 'children' }"
            node-key="id"
            default-expand-all
            highlight-current
            :expand-on-click-node="false"
            @node-click="onNodeClick"
          >
            <template #default="{ node, data }">
              <div class="tree-node">
                <div class="tree-node-left">
                  <el-tag v-if="data.level === 1" type="" size="small" effect="dark" style="margin-right: 8px">区域</el-tag>
                  <el-tag v-else type="success" size="small" effect="plain" style="margin-right: 8px">项目</el-tag>
                  <span class="tree-node-name">{{ data.name }}</span>
                  <span v-if="data.code" class="tree-node-code">{{ data.code }}</span>
                </div>
                <div class="tree-node-right">
                  <el-tag type="info" size="small" effect="plain" style="margin-right: 8px">
                    {{ data._count?.devices || 0 }} 台
                  </el-tag>
                  <el-button size="small" type="primary" link @click.stop="showAddChild(data)" v-if="data.level === 1">
                    + 子项目
                  </el-button>
                  <el-button size="small" type="primary" link @click.stop="showEdit(data)">编辑</el-button>
                  <el-popconfirm
                    :title="`确认删除「${data.name}」？`"
                    @confirm.stop="handleDelete(data)"
                  >
                    <template #reference>
                      <el-button size="small" type="danger" link @click.stop>删除</el-button>
                    </template>
                  </el-popconfirm>
                </div>
              </div>
            </template>
          </el-tree>
        </el-card>
      </el-col>

      <!-- 右侧：分类详情/设备列表 -->
      <el-col :span="14">
        <el-card class="card-container" v-if="selectedCategory">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <div>
                <el-tag :type="selectedCategory.level === 1 ? '' : 'success'" effect="dark">
                  {{ selectedCategory.level === 1 ? '区域' : '项目' }}
                </el-tag>
                <span style="margin-left: 12px; font-size: 18px; font-weight: 600">{{ selectedCategory.name }}</span>
                <el-tag v-if="selectedCategory.code" type="info" size="small" style="margin-left: 8px">{{ selectedCategory.code }}</el-tag>
              </div>
              <div>
                <span style="color: #909399">{{ deviceTotal }} 台设备</span>
              </div>
            </div>
          </template>

          <!-- 子分类列表（一级区域时显示） -->
          <div v-if="selectedCategory.level === 1 && selectedCategory.children?.length" style="margin-bottom: 20px">
            <h4 style="margin-bottom: 12px">下属项目</h4>
            <el-row :gutter="12">
              <el-col :span="8" v-for="child in selectedCategory.children" :key="child.id">
                <el-card shadow="hover" class="child-card" @click="onNodeClick(child)">
                  <div style="display: flex; justify-content: space-between; align-items: center">
                    <div>
                      <b>{{ child.name }}</b>
                      <div style="color: #909399; font-size: 12px; margin-top: 4px">{{ child._count?.devices || 0 }} 台设备</div>
                    </div>
                    <el-icon><ArrowRight /></el-icon>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>

          <!-- 关联设备列表 -->
          <h4 style="margin-bottom: 12px">关联设备</h4>
          <el-table :data="categoryDevices" v-loading="devicesLoading" size="small">
            <el-table-column label="编号" prop="code" width="110">
              <template #default="{ row }"><b>{{ row.code }}</b></template>
            </el-table-column>
            <el-table-column label="名称" prop="name" />
            <el-table-column label="类型" prop="type" width="80" />
            <el-table-column label="位置" prop="location" />
            <el-table-column label="状态" prop="status" width="80">
              <template #default="{ row }">
                <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!devicesLoading && categoryDevices.length === 0" description="该分类下暂无设备" />
        </el-card>

        <el-card class="card-container" v-else>
          <el-empty description="点击左侧分类查看详情" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="modalVisible"
      :title="dialogTitle"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="form" label-width="90px">
        <el-form-item label="分类名称" required>
          <el-input v-model="form.name" :placeholder="form.level === 1 ? '如：东区、西区' : '如：东门监控、广场项目'" />
        </el-form-item>
        <el-form-item label="分类编码">
          <el-input v-model="form.code" placeholder="可选，如 EAST-GATE" />
        </el-form-item>
        <el-form-item label="父级分类" v-if="!form.parentId || isEdit">
          <el-select v-model="form.parentId" clearable placeholder="无（一级区域）" style="width: 100%" :disabled="isEdit">
            <el-option v-for="r in regions" :key="r.id" :label="r.name" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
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
import { ref, reactive, onMounted, computed } from 'vue';
import { categoryApi, deviceApi } from '@/api';
import { ElMessage } from 'element-plus';

const loading = ref(false);
const saving = ref(false);
const devicesLoading = ref(false);
const treeData = ref<any[]>([]);
const regions = ref<any[]>([]);
const selectedCategory = ref<any>(null);
const categoryDevices = ref<any[]>([]);
const modalVisible = ref(false);
const isEdit = ref(false);
let editId = '';

const form = reactive({
  name: '', code: '', parentId: '', level: 1, sort: 0, remark: '',
});

const deviceTotal = computed(() => {
  if (!selectedCategory.value) return 0;
  if (selectedCategory.value._count?.devices) return selectedCategory.value._count.devices;
  return categoryDevices.value.length;
});

const dialogTitle = computed(() => {
  if (isEdit.value) return '编辑分类';
  return form.parentId ? '新增项目' : '新增区域';
});

const statusType = (s: string) => ({ ONLINE: 'success', OFFLINE: 'info', FAULT: 'danger', MAINTENANCE: 'warning' }[s] || '');
const statusText = (s: string) => ({ ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中' }[s] || s);

async function loadTree() {
  loading.value = true;
  try {
    const res = await categoryApi.tree();
    treeData.value = res.data;
    regions.value = res.data.map((r: any) => ({ id: r.id, name: r.name }));
  } finally { loading.value = false; }
}

async function onNodeClick(data: any) {
  selectedCategory.value = data;
  devicesLoading.value = true;
  try {
    const res = await deviceApi.list({ pageSize: 100, categoryId: data.id });
    categoryDevices.value = res.data.list || [];
  } finally { devicesLoading.value = false; }
}

function showAddRegion() {
  isEdit.value = false;
  editId = '';
  Object.assign(form, { name: '', code: '', parentId: '', level: 1, sort: 0, remark: '' });
  modalVisible.value = true;
}

function showAddChild(parent: any) {
  isEdit.value = false;
  editId = '';
  Object.assign(form, { name: '', code: '', parentId: parent.id, level: 2, sort: 0, remark: '' });
  modalVisible.value = true;
}

function showEdit(data: any) {
  isEdit.value = true;
  editId = data.id;
  Object.assign(form, { name: data.name, code: data.code || '', parentId: data.parentId || '', level: data.level, sort: data.sort || 0, remark: data.remark || '' });
  modalVisible.value = true;
}

async function handleSave() {
  if (!form.name) return ElMessage.warning('请输入分类名称');
  saving.value = true;
  try {
    if (isEdit.value) {
      await categoryApi.update(editId, { name: form.name, code: form.code, sort: form.sort, remark: form.remark });
      ElMessage.success('更新成功');
    } else {
      await categoryApi.create(form);
      ElMessage.success('创建成功');
    }
    modalVisible.value = false;
    loadTree();
  } finally { saving.value = false; }
}

async function handleDelete(data: any) {
  try {
    await categoryApi.delete(data.id);
    ElMessage.success('删除成功');
    if (selectedCategory.value?.id === data.id) selectedCategory.value = null;
    loadTree();
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败');
  }
}

onMounted(loadTree);
</script>

<style scoped>
.tree-node {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-right: 8px;
}

.tree-node-left {
  display: flex;
  align-items: center;
  gap: 4px;
}

.tree-node-name {
  font-weight: 500;
}

.tree-node-code {
  color: #c0c4cc;
  font-size: 12px;
  margin-left: 6px;
  font-family: monospace;
}

.tree-node-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.child-card {
  cursor: pointer;
  margin-bottom: 12px;
}

.child-card:hover {
  border-color: #409eff;
}

:deep(.el-tree-node__content) {
  height: 40px;
}
</style>
