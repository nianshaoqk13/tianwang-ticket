<template>
  <div>
    <el-form inline style="margin-bottom: 16px">
      <el-form-item><el-input v-model="keyword" placeholder="搜索物料名称/编码" clearable @clear="loadData" style="width: 220px" /></el-form-item>
      <el-form-item>
        <el-select v-model="category" placeholder="全部分类" clearable style="width: 140px">
          <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
        </el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" @click="loadData">查询</el-button></el-form-item>
      <el-form-item style="float: right">
        <el-button type="primary" @click="showCreate"><el-icon><Plus /></el-icon> 新建物料</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="list" v-loading="loading" size="small" stripe>
      <el-table-column label="编码" prop="code" width="120" />
      <el-table-column label="名称" prop="name" width="150" />
      <el-table-column label="分类" prop="category" width="100" />
      <el-table-column label="规格" prop="specification" show-overflow-tooltip />
      <el-table-column label="单位" prop="unit" width="60" />
      <el-table-column label="库存" width="80">
        <template #default="{ row }">
          <el-tag :type="row.stockQty <= row.minQty ? 'danger' : 'success'" size="small">{{ row.stockQty }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最低库存" prop="minQty" width="80" />
      <el-table-column label="单价" width="80">
        <template #default="{ row }">{{ row.price ? '¥' + row.price : '-' }}</template>
      </el-table-column>
      <el-table-column label="位置" prop="location" width="100" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="showEdit(row)">编辑</el-button>
          <el-button size="small" type="success" @click="showInbound(row)">入库</el-button>
          <el-button size="small" type="warning" @click="showOutbound(row)">出库</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination style="margin-top: 16px; justify-content: flex-end" v-model:current-page="page" :total="total" :page-size="20" layout="total, prev, pager, next" @current-change="loadData" />

    <!-- Create/Edit Dialog -->
    <el-dialog v-model="dialogVisible" :title="editing ? '编辑物料' : '新建物料'" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="编码"><el-input v-model="form.code" :disabled="!!editing" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category" allow-create filterable placeholder="选择或输入分类" style="width:100%">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="规格"><el-input v-model="form.specification" /></el-form-item>
        <el-form-item label="单位"><el-input v-model="form.unit" /></el-form-item>
        <el-form-item label="最低库存"><el-input-number v-model="form.minQty" :min="0" /></el-form-item>
        <el-form-item label="单价"><el-input-number v-model="form.price" :min="0" :precision="2" /></el-form-item>
        <el-form-item label="位置"><el-input v-model="form.location" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- Inbound Dialog -->
    <el-dialog v-model="inboundVisible" title="入库" width="400px">
      <el-form :model="inboundForm" label-width="80px">
        <el-form-item label="物料"><el-text>{{ inboundForm.name }}</el-text></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="inboundForm.quantity" :min="1" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="inboundForm.remark" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="inboundVisible = false">取消</el-button>
        <el-button type="primary" @click="handleInbound">确认入库</el-button>
      </template>
    </el-dialog>

    <!-- Outbound Dialog -->
    <el-dialog v-model="outboundVisible" title="出库领用" width="400px">
      <el-form :model="outboundForm" label-width="80px">
        <el-form-item label="物料"><el-text>{{ outboundForm.name }}</el-text></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="outboundForm.quantity" :min="1" :max="outboundForm.maxQty" /></el-form-item>
        <el-form-item label="领用人">
          <el-select v-model="outboundForm.technicianId" filterable placeholder="选择领用人" style="width:100%">
            <el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="outboundForm.remark" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="outboundVisible = false">取消</el-button>
        <el-button type="primary" @click="handleOutbound">确认出库</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { inventoryApi, userApi } from '@/api';
import { ElMessage } from 'element-plus';

const loading = ref(false);
const list = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const keyword = ref('');
const category = ref('');
const categories = ref<string[]>([]);
const technicians = ref<any[]>([]);
const dialogVisible = ref(false);
const editing = ref<any>(null);
const form = reactive({ code: '', name: '', category: '', specification: '', unit: '个', minQty: 5, price: null as number|null, location: '' });
const inboundVisible = ref(false);
const inboundForm = reactive({ id: '', name: '', quantity: 1, remark: '' });
const outboundVisible = ref(false);
const outboundForm = reactive({ id: '', name: '', quantity: 1, maxQty: 999, technicianId: '', remark: '' });

const loadData = async () => {
  loading.value = true;
  try {
    const params: any = { page: page.value, pageSize: 20 };
    if (keyword.value) params.keyword = keyword.value;
    if (category.value) params.category = category.value;
    const res = await inventoryApi.items(params);
    list.value = res.data.list;
    total.value = res.data.total;
  } finally { loading.value = false; }
};

const loadCategories = async () => {
  const res = await inventoryApi.categories();
  categories.value = res.data;
};

const showCreate = () => {
  editing.value = null;
  Object.assign(form, { code: '', name: '', category: '', specification: '', unit: '个', minQty: 5, price: null, location: '' });
  dialogVisible.value = true;
};

const showEdit = (row: any) => {
  editing.value = row;
  Object.assign(form, { code: row.code, name: row.name, category: row.category || '', specification: row.specification || '', unit: row.unit, minQty: row.minQty, price: row.price, location: row.location || '' });
  dialogVisible.value = true;
};

const handleSave = async () => {
  try {
    if (editing.value) {
      await inventoryApi.updateItem(editing.value.id, form);
    } else {
      await inventoryApi.createItem(form);
    }
    ElMessage.success('保存成功');
    dialogVisible.value = false;
    loadData();
    loadCategories();
  } catch(e) {}
};

const showInbound = (row: any) => {
  Object.assign(inboundForm, { id: row.id, name: row.name, quantity: 1, remark: '' });
  inboundVisible.value = true;
};

const handleInbound = async () => {
  await inventoryApi.inbound({ itemId: inboundForm.id, quantity: inboundForm.quantity, remark: inboundForm.remark });
  ElMessage.success('入库成功');
  inboundVisible.value = false;
  loadData();
};

const showOutbound = (row: any) => {
  Object.assign(outboundForm, { id: row.id, name: row.name, quantity: 1, maxQty: row.stockQty, technicianId: '', remark: '' });
  outboundVisible.value = true;
};

const handleOutbound = async () => {
  await inventoryApi.outbound({ itemId: outboundForm.id, quantity: outboundForm.quantity, technicianId: outboundForm.technicianId, remark: outboundForm.remark });
  ElMessage.success('出库成功');
  outboundVisible.value = false;
  loadData();
};

onMounted(async () => {
  loadData();
  loadCategories();
  const res = await userApi.technicians();
  technicians.value = res.data;
});
</script>
