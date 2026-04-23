<template>
  <div>
    <!-- 统计卡片 -->
    <el-row :gutter="16" style="margin-bottom: 16px">
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="物料总数" :value="stats.totalItems" /></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="库存总量" :value="stats.totalStock" /></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="库存预警" :value="stats.lowStock"><template #prefix><el-icon color="#f56c6c"><Warning /></el-icon></template></el-statistic></el-card></el-col>
      <el-col :span="6"><el-card shadow="hover"><el-statistic title="待审调拨" :value="stats.pendingTransfers"><template #prefix><el-icon color="#e6a23c"><Clock /></el-icon></template></el-statistic></el-card></el-col>
    </el-row>

    <!-- 操作栏 -->
    <el-card style="margin-bottom: 16px">
      <el-form inline>
        <el-form-item>
          <el-input v-model="keyword" placeholder="搜索物料名称/编码" clearable style="width: 200px" @clear="loadData" />
        </el-form-item>
        <el-form-item>
          <el-select v-model="category" placeholder="全部分类" clearable style="width: 140px">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="lowStockOnly" label="仅显示低库存" @change="loadData" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
        <el-form-item style="float: right">
          <el-button type="success" @click="quickInbound = true"><el-icon><Plus /></el-icon> 快速入库</el-button>
          <el-button type="primary" @click="showDialog('create')"><el-icon><Plus /></el-icon> 新建物料</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 物料表格 -->
    <el-card>
      <el-table :data="list" v-loading="loading" size="small" stripe empty-text="暂无物料数据">
        <el-table-column label="编码" prop="code" width="110" />
        <el-table-column label="名称" prop="name" width="140" />
        <el-table-column label="分类" prop="category" width="90" />
        <el-table-column label="规格" prop="specification" show-overflow-tooltip />
        <el-table-column label="单位" prop="unit" width="55" />
        <el-table-column label="库存" width="80" sortable>
          <template #default="{ row }">
            <el-tag :type="row.stockQty <= row.minQty ? 'danger' : 'success'" size="small" effect="dark">{{ row.stockQty }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最低" prop="minQty" width="55" />
        <el-table-column label="单价" width="75">
          <template #default="{ row }">{{ row.price ? '¥' + row.price : '-' }}</template>
        </el-table-column>
        <el-table-column label="位置" prop="location" width="80" />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button-group>
              <el-button size="small" type="success" plain @click="showDialog('inbound', row)">入库</el-button>
              <el-button size="small" type="warning" plain @click="showDialog('outbound', row)">出库</el-button>
              <el-button size="small" type="primary" plain @click="showDialog('transfer', row)">调拨</el-button>
            </el-button-group>
            <el-button-group style="margin-left: 4px">
              <el-button size="small" @click="showDialog('edit', row)">编辑</el-button>
              <el-button size="small" type="danger" plain @click="handleDelete(row)">删除</el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :total="total" :page-sizes="[10,20,50,100]" layout="total, sizes, prev, pager, next" @change="loadData" />
      </div>
    </el-card>

    <!-- 统一对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" :width="dialogType === 'transfer' ? 500 : 450">
      <el-form v-if="dialogType === 'create' || dialogType === 'edit'" :model="form" label-width="80px">
        <el-form-item label="编码"><el-input v-model="form.code" :disabled="dialogType === 'edit'" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category" allow-create filterable placeholder="选择或输入" style="width:100%">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="规格"><el-input v-model="form.specification" /></el-form-item>
        <el-form-item label="单位"><el-input v-model="form.unit" /></el-form-item>
        <el-form-item label="最低库存"><el-input-number v-model="form.minQty" :min="0" /></el-form-item>
        <el-form-item label="单价"><el-input-number v-model="form.price" :min="0" :precision="2" /></el-form-item>
        <el-form-item label="位置"><el-input v-model="form.location" /></el-form-item>
      </el-form>
      <el-form v-if="dialogType === 'inbound'" :model="inboundForm" label-width="80px">
        <el-form-item label="物料"><el-text>{{ currentRow?.name }} ({{ currentRow?.code }})</el-text></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="inboundForm.quantity" :min="1" style="width:100%" /></el-form-item>
        <el-form-item label="序列号"><el-input v-model="inboundForm.serialNo" placeholder="可选，设备序列号" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="inboundForm.remark" placeholder="如：采购入库/退货入库" /></el-form-item>
      </el-form>
      <el-form v-if="dialogType === 'outbound'" :model="outboundForm" label-width="80px">
        <el-form-item label="物料"><el-text>{{ currentRow?.name }} (库存: {{ currentRow?.stockQty }})</el-text></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="outboundForm.quantity" :min="1" :max="currentRow?.stockQty" style="width:100%" /></el-form-item>
        <el-form-item label="领用人">
          <el-select v-model="outboundForm.technicianId" filterable placeholder="选择领用人" style="width:100%">
            <el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联工单"><el-input v-model="outboundForm.ticketId" placeholder="工单ID（可选）" /></el-form-item>
        <el-form-item label="序列号"><el-input v-model="outboundForm.serialNo" placeholder="可选，设备序列号" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="outboundForm.remark" placeholder="如：维修领用" /></el-form-item>
      </el-form>
      <el-form v-if="dialogType === 'transfer'" :model="transferForm" label-width="80px">
        <el-form-item label="物料"><el-text>{{ currentRow?.name }} (库存: {{ currentRow?.stockQty }})</el-text></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="transferForm.quantity" :min="1" :max="currentRow?.stockQty" style="width:100%" /></el-form-item>
        <el-form-item label="调出位置"><el-input v-model="transferForm.fromLocation" :placeholder="currentRow?.location || '从哪个仓库'" /></el-form-item>
        <el-form-item label="调入位置"><el-input v-model="transferForm.toLocation" placeholder="调往哪个仓库/区域" /></el-form-item>
        <el-form-item label="接收人">
          <el-select v-model="transferForm.toUserId" filterable clearable placeholder="选择接收人（可选）" style="width:100%">
            <el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="序列号"><el-input v-model="transferForm.serialNo" placeholder="可选，设备序列号" /></el-form-item>
        <el-form-item label="原因"><el-input v-model="transferForm.reason" type="textarea" :rows="2" placeholder="调拨原因" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleDialogSubmit">确认</el-button>
      </template>
    </el-dialog>

    <!-- 快速入库对话框 -->
    <el-dialog v-model="quickInbound" title="快速入库" width="550px">
      <el-alert title="选择已有物料入库，或直接新建物料并入库" type="info" :closable="false" style="margin-bottom: 16px" />
      <el-form :model="quickForm" label-width="80px">
        <el-form-item label="物料">
          <el-select v-model="quickForm.itemId" filterable remote reserve-keyword :remote-method="searchItems" placeholder="搜索已有物料" style="width:100%" @change="onQuickItemSelect">
            <el-option v-for="it in quickSearchResults" :key="it.id" :label="it.code + ' ' + it.name + ' (库存:' + it.stockQty + ')'" :value="it.id" />
          </el-select>
        </el-form-item>
        <el-divider v-if="!quickForm.itemId" content-position="center">或新建物料</el-divider>
        <template v-if="!quickForm.itemId">
          <el-form-item label="编码"><el-input v-model="quickForm.code" /></el-form-item>
          <el-form-item label="名称"><el-input v-model="quickForm.name" /></el-form-item>
          <el-form-item label="分类">
            <el-select v-model="quickForm.category" allow-create filterable placeholder="选择或输入" style="width:100%">
              <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
            </el-select>
          </el-form-item>
          <el-form-item label="规格"><el-input v-model="quickForm.specification" /></el-form-item>
          <el-form-item label="单位"><el-input v-model="quickForm.unit" /></el-form-item>
        </template>
        <el-form-item label="入库数量"><el-input-number v-model="quickForm.quantity" :min="1" style="width:100%" /></el-form-item>
        <el-form-item label="序列号"><el-input v-model="quickForm.serialNo" placeholder="可选" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="quickForm.remark" placeholder="如：新采购入库" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="quickInbound = false">取消</el-button>
        <el-button type="primary" @click="handleQuickInbound">确认入库</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { inventoryApi, userApi } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const loading = ref(false);
const list = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const keyword = ref('');
const category = ref('');
const lowStockOnly = ref(false);
const quickInbound = ref(false);
const categories = ref<string[]>([]);
const technicians = ref<any[]>([]);
const stats = ref({ totalItems: 0, totalStock: 0, lowStock: 0, pendingTransfers: 0 });

const dialogVisible = ref(false);
const dialogType = ref('create');
const currentRow = ref<any>(null);
const form = reactive({ code: '', name: '', category: '', specification: '', unit: '个', minQty: 5, price: null as number|null, location: '' });
const inboundForm = reactive({ quantity: 1, remark: '', serialNo: '' });
const outboundForm = reactive({ quantity: 1, technicianId: '', ticketId: '', remark: '', serialNo: '' });
const quickForm = reactive({ itemId: '', code: '', name: '', category: '', specification: '', unit: '个', quantity: 1, serialNo: '', remark: '' });
const quickSearchResults = ref<any[]>([]);
const transferForm = reactive({ quantity: 1, fromLocation: '', toLocation: '', toUserId: '', reason: '', serialNo: '' });

async function searchItems(query: string) {
  if (!query) { quickSearchResults.value = []; return; }
  const res = await inventoryApi.items({ keyword: query, pageSize: 20 });
  quickSearchResults.value = res.data.list;
}

function onQuickItemSelect(id: string) {
  const item = quickSearchResults.value.find(i => i.id === id);
  if (item) { quickForm.name = item.name; quickForm.code = item.code; }
}

async function handleQuickInbound() {
  try {
    if (quickForm.itemId) {
      await inventoryApi.inbound({ itemId: quickForm.itemId, quantity: quickForm.quantity, serialNo: quickForm.serialNo, remark: quickForm.remark });
    } else {
      if (!quickForm.code || !quickForm.name) return ElMessage.warning('请填写编码和名称');
      const res = await inventoryApi.createItem(quickForm);
      await inventoryApi.inbound({ itemId: res.data.id, quantity: quickForm.quantity, serialNo: quickForm.serialNo, remark: quickForm.remark });
    }
    ElMessage.success('入库成功');
    quickInbound.value = false;
    Object.assign(quickForm, { itemId: '', code: '', name: '', category: '', specification: '', unit: '个', quantity: 1, serialNo: '', remark: '' });
    loadData();
    loadStats();
  } catch(e) {}
}

const dialogTitle = computed(() => ({ create: '新建物料', edit: '编辑物料', inbound: '入库', outbound: '出库领用', transfer: '调拨申请' }[dialogType.value] || ''));

const loadData = async () => {
  loading.value = true;
  try {
    const params: any = { page: page.value, pageSize: pageSize.value };
    if (keyword.value) params.keyword = keyword.value;
    if (category.value) params.category = category.value;
    if (lowStockOnly.value) params.lowStock = '1';
    const res = await inventoryApi.items(params);
    list.value = res.data.list;
    total.value = res.data.total;
  } finally { loading.value = false; }
};

function search() { page.value = 1; loadData(); }
function resetFilters() { keyword.value = ''; category.value = ''; lowStockOnly.value = false; page.value = 1; loadData(); }

const loadStats = async () => {
  const res = await inventoryApi.stats();
  stats.value = res.data;
};

const showDialog = (type: string, row?: any) => {
  dialogType.value = type;
  currentRow.value = row || null;
  if (type === 'create') Object.assign(form, { code: '', name: '', category: '', specification: '', unit: '个', minQty: 5, price: null, location: '' });
  if (type === 'edit' && row) Object.assign(form, { code: row.code, name: row.name, category: row.category, specification: row.specification, unit: row.unit, minQty: row.minQty, price: row.price, location: row.location });
  if (type === 'inbound') Object.assign(inboundForm, { quantity: 1, remark: '', serialNo: '' });
  if (type === 'outbound') Object.assign(outboundForm, { quantity: 1, technicianId: '', ticketId: '', remark: '', serialNo: '' });
  if (type === 'transfer') Object.assign(transferForm, { quantity: 1, fromLocation: row?.location || '', toLocation: '', toUserId: '', reason: '', serialNo: '' });
  dialogVisible.value = true;
};

const handleDialogSubmit = async () => {
  try {
    switch (dialogType.value) {
      case 'create': await inventoryApi.createItem(form); break;
      case 'edit': await inventoryApi.updateItem(currentRow.value.id, form); break;
      case 'inbound': await inventoryApi.inbound({ itemId: currentRow.value.id, ...inboundForm }); break;
      case 'outbound': await inventoryApi.outbound({ itemId: currentRow.value.id, ...outboundForm }); break;
      case 'transfer': await inventoryApi.createTransfer({ itemId: currentRow.value.id, ...transferForm }); break;
    }
    ElMessage.success('操作成功');
    dialogVisible.value = false;
    loadData();
    loadStats();
  } catch(e) {}
};

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确认删除 ' + row.name + '？', '提示', { type: 'warning' }).then(async () => {
    await inventoryApi.deleteItem(row.id);
    ElMessage.success('已删除');
    loadData();
  });
};

onMounted(async () => {
  loadData();
  loadStats();
  const [catRes, userRes] = await Promise.all([inventoryApi.categories(), userApi.technicians()]);
  categories.value = catRes.data;
  technicians.value = userRes.data;
});
</script>
