<template>
  <div class="stocktaking">
    <div class="page-header">
      <div>
        <h2 style="margin: 0; font-size: 22px; color: #1a1a2e;">库存盘点</h2>
        <p style="margin: 4px 0 0; color: #8c8c8c; font-size: 13px;">核对系统库存与实物数量，提交盘点调整</p>
      </div>
      <el-space>
        <el-button @click="loadData" :loading="loading"><el-icon><Refresh /></el-icon> 刷新</el-button>
        <el-button type="primary" @click="batchAdjust" :disabled="changedItems.length === 0" :loading="submitting">
          <el-icon><Check /></el-icon> 提交调整 ({{ changedItems.length }})
        </el-button>
      </el-space>
    </div>

    <!-- 汇总 -->
    <el-row :gutter="16" style="margin-bottom: 16px">
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="盘点物料" :value="items.length" /></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="有差异" :value="changedItems.length"><template #prefix><el-icon color="#faad14"><Warning /></el-icon></template></el-statistic></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="盘盈" :value="profitCount"><template #prefix><el-icon color="#52c41a"><Top /></el-icon></template></el-statistic></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="盘亏" :value="lossCount"><template #prefix><el-icon color="#f5222d"><Bottom /></el-icon></template></el-statistic></el-card></el-col>
    </el-row>

    <!-- 筛选 -->
    <el-card style="margin-bottom: 16px">
      <el-form inline>
        <el-form-item><el-input v-model="keyword" placeholder="搜索物料" clearable style="width: 200px" @clear="loadData" /></el-form-item>
        <el-form-item>
          <el-select v-model="categoryFilter" placeholder="全部分类" clearable style="width: 140px">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-select v-model="showMode" style="width: 140px">
            <el-option label="全部物料" value="all" />
            <el-option label="仅差异" value="diff" />
            <el-option label="仅盘盈" value="profit" />
            <el-option label="仅盘亏" value="loss" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="loadData">查询</el-button></el-form-item>
        <el-form-item><el-button @click="resetAll">清空盘点</el-button></el-form-item>
      </el-form>
    </el-card>

    <!-- 盘点表格 -->
    <el-card>
      <el-table :data="pagedItems" v-loading="loading" size="small" stripe row-key="id" empty-text="暂无物料数据">
        <el-table-column label="编码" prop="code" width="100" fixed />
        <el-table-column label="名称" prop="name" width="150" fixed />
        <el-table-column label="分类" prop="category" width="90" />
        <el-table-column label="规格" prop="specification" show-overflow-tooltip />
        <el-table-column label="单位" prop="unit" width="55" />
        <el-table-column label="系统库存" width="90" sortable>
          <template #default="{ row }"><span style="font-weight: 600">{{ row.stockQty }}</span></template>
        </el-table-column>
        <el-table-column label="实际数量" width="140">
          <template #default="{ row }">
            <el-input-number v-model="actualCounts[row.id]" :min="0" size="small" style="width: 120px" @change="onCountChange(row)" />
          </template>
        </el-table-column>
        <el-table-column label="差异" width="100" sortable :sort-method="(a,b) => getDiff(a) - getDiff(b)">
          <template #default="{ row }">
            <el-tag v-if="getDiff(row) === 0" type="info" size="small">—</el-tag>
            <el-tag v-else-if="getDiff(row) > 0" type="success" size="small" effect="dark">+{{ getDiff(row) }}</el-tag>
            <el-tag v-else type="danger" size="small" effect="dark">{{ getDiff(row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag v-if="getDiff(row) > 0" type="success" size="small" effect="plain">盘盈</el-tag>
            <el-tag v-else-if="getDiff(row) < 0" type="danger" size="small" effect="plain">盘亏</el-tag>
            <el-tag v-else type="info" size="small" effect="plain">正常</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :total="filteredItems.length" :page-sizes="[20,50,100]" layout="total, sizes, prev, pager, next" />
      </div>
    </el-card>

    <!-- 结果弹窗 -->
    <el-dialog v-model="resultVisible" title="盘点结果" width="500px">
      <el-result :icon="resultData.failed === 0 ? 'success' : 'warning'" :title="resultData.failed === 0 ? '盘点完成' : '部分成功'">
        <template #sub-title>
          <p>成功调整 {{ resultData.success }} 项，失败 {{ resultData.failed }} 项</p>
        </template>
      </el-result>
      <template #footer><el-button type="primary" @click="resultVisible = false; loadData()">确定</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { inventoryApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const loading = ref(false);
const submitting = ref(false);
const items = ref<any[]>([]);
const keyword = ref('');
const categoryFilter = ref('');
const showMode = ref('all');
const categories = ref<string[]>([]);
const actualCounts = reactive<Record<string, number>>({});
const resultVisible = ref(false);
const resultData = ref({ success: 0, failed: 0 });
const page = ref(1);
const pageSize = ref(20);

const getDiff = (row: any) => {
  const actual = actualCounts[row.id];
  if (actual === undefined || actual === null) return 0;
  return actual - row.stockQty;
};

const changedItems = computed(() => items.value.filter(i => getDiff(i) !== 0));
const profitCount = computed(() => items.value.filter(i => getDiff(i) > 0).length);
const lossCount = computed(() => items.value.filter(i => getDiff(i) < 0).length);

const filteredItems = computed(() => {
  let list = items.value;
  if (keyword.value) {
    const kw = keyword.value.toLowerCase();
    list = list.filter(i => i.name.toLowerCase().includes(kw) || i.code.toLowerCase().includes(kw));
  }
  if (categoryFilter.value) {
    list = list.filter(i => i.category === categoryFilter.value);
  }
  if (showMode.value === 'diff') list = list.filter(i => getDiff(i) !== 0);
  else if (showMode.value === 'profit') list = list.filter(i => getDiff(i) > 0);
  else if (showMode.value === 'loss') list = list.filter(i => getDiff(i) < 0);
  return list;
});

const pagedItems = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return filteredItems.value.slice(start, start + pageSize.value);
});

function onCountChange(row: any) {}

function resetAll() {
  items.value.forEach(i => { actualCounts[i.id] = i.stockQty; });
}

async function loadData() {
  loading.value = true;
  try {
    const res = await inventoryApi.items({ pageSize: 500 });
    items.value = res.data.list;
    items.value.forEach(i => { if (actualCounts[i.id] === undefined) actualCounts[i.id] = i.stockQty; });
    const catRes = await inventoryApi.categories();
    categories.value = catRes.data;
  } finally { loading.value = false; }
}

async function batchAdjust() {
  const changes = changedItems.value;
  if (changes.length === 0) return;
  await ElMessageBox.confirm('确认提交 ' + changes.length + ' 项盘点调整？', '盘点确认', { type: 'warning' });
  submitting.value = true;
  let success = 0, failed = 0;
  for (const item of changes) {
    try {
      await inventoryApi.adjust({ itemId: item.id, newQty: actualCounts[item.id], remark: '盘点调整: ' + item.stockQty + ' → ' + actualCounts[item.id] });
      item.stockQty = actualCounts[item.id];
      success++;
    } catch { failed++; }
  }
  submitting.value = false;
  resultData.value = { success, failed };
  resultVisible.value = true;
}

onMounted(loadData);
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
</style>
