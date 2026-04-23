<template>
  <div>
    <el-card style="margin-bottom: 16px">
      <el-form inline>
        <el-form-item>
          <el-select v-model="filters.type" placeholder="全部类型" clearable style="width: 120px">
            <el-option label="入库" value="INBOUND" /><el-option label="领用出库" value="OUTBOUND" />
            <el-option label="退还入库" value="RETURN" /><el-option label="确认使用" value="USE" />
            <el-option label="盘点调整" value="ADJUST" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-date-picker v-model="filters.dateRange" type="daterange" range-separator="-" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 260px" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="filters.keyword" placeholder="物料名称/编码" clearable style="width: 160px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="success" @click="handleExport"><el-icon><Download /></el-icon> 导出</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <el-table :data="list" v-loading="loading" size="small" stripe empty-text="暂无出入库记录">
        <el-table-column label="时间" width="160">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm:ss') }}</template>
        </el-table-column>
        <el-table-column label="物料" width="180">
          <template #default="{ row }">{{ row.item?.code }} {{ row.item?.name }}</template>
        </el-table-column>
        <el-table-column label="类型" width="100">
          <template #default="{ row }"><el-tag :type="typeTag(row.type)" size="small" effect="plain">{{ typeText(row.type) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="数量" prop="quantity" width="70" />
        <el-table-column label="库存变化" width="110">
          <template #default="{ row }">{{ row.beforeQty }} → {{ row.afterQty }}</template>
        </el-table-column>
        <el-table-column label="操作人" prop="operator.realName" width="80" />
        <el-table-column label="领用人" prop="technician.realName" width="80" />
        <el-table-column label="工单" width="140">
          <template #default="{ row }">
            <el-link v-if="row.ticket" type="primary" @click="$router.push('/tickets/' + row.ticket.id)">{{ row.ticket.ticketNo }}</el-link>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="序列号" prop="serialNo" width="120" />
        <el-table-column label="备注" prop="remark" show-overflow-tooltip />
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :total="total" :page-sizes="[10,20,50,100]" layout="total, sizes, prev, pager, next" @change="loadData" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { inventoryApi } from '@/api';
import dayjs from 'dayjs';

const loading = ref(false);
const list = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const filters = reactive({ type: '', dateRange: null as any, keyword: '' });

const typeMap: Record<string, {text:string;type:string}> = {
  INBOUND: { text: '入库', type: 'success' }, OUTBOUND: { text: '领用出库', type: 'warning' },
  RETURN: { text: '退还入库', type: 'info' }, USE: { text: '确认使用', type: 'danger' }, ADJUST: { text: '盘点调整', type: '' },
  TRANSFER_OUT: { text: '调拨出库', type: 'warning' }, TRANSFER_IN: { text: '调拨入库', type: 'success' },
};
const typeText = (t: string) => typeMap[t]?.text || t;
const typeTag = (t: string) => typeMap[t]?.type || '';

const loadData = async () => {
  loading.value = true;
  try {
    const params: any = { page: page.value, pageSize: pageSize.value };
    if (filters.type) params.type = filters.type;
    if (filters.keyword) params.keyword = filters.keyword;
    if (filters.dateRange) {
      params.startDate = filters.dateRange[0];
      params.endDate = filters.dateRange[1];
    }
    const res = await inventoryApi.transactions(params);
    list.value = res.data.list;
    total.value = res.data.total;
  } finally { loading.value = false; }
};

function search() { page.value = 1; loadData(); }
function resetFilters() { filters.type = ''; filters.dateRange = null; filters.keyword = ''; page.value = 1; loadData(); }
function handleExport() {
  const params: any = {};
  if (filters.type) params.type = filters.type;
  if (filters.dateRange) { params.startDate = filters.dateRange[0]; params.endDate = filters.dateRange[1]; }
  inventoryApi.exportTransactions(params);
}

onMounted(loadData);
</script>
