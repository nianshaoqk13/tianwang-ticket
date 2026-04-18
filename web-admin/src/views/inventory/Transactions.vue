<template>
  <div>
    <el-form inline style="margin-bottom: 16px">
      <el-form-item>
        <el-select v-model="type" placeholder="全部类型" clearable style="width: 120px">
          <el-option label="入库" value="INBOUND" /><el-option label="领用出库" value="OUTBOUND" />
          <el-option label="退还入库" value="RETURN" /><el-option label="确认使用" value="USE" />
          <el-option label="盘点调整" value="ADJUST" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-date-picker v-model="dateRange" type="daterange" range-separator="-" start-placeholder="Start" end-placeholder="End" style="width: 260px" />
      </el-form-item>
      <el-form-item><el-button type="primary" @click="loadData">查询</el-button></el-form-item>
    </el-form>

    <el-table :data="list" v-loading="loading" size="small" stripe>
      <el-table-column label="时间" width="160">
        <template #default="{ row }">{{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm:ss') }}</template>
      </el-table-column>
      <el-table-column label="物料" width="180">
        <template #default="{ row }">{{ row.item?.code }} {{ row.item?.name }}</template>
      </el-table-column>
      <el-table-column label="类型" width="90">
        <template #default="{ row }"><el-tag :type="typeTag(row.type)" size="small" effect="plain">{{ typeText(row.type) }}</el-tag></template>
      </el-table-column>
      <el-table-column label="数量" prop="quantity" width="70" />
      <el-table-column label="库存变化" width="100">
        <template #default="{ row }">{{ row.beforeQty }} → {{ row.afterQty }}</template>
      </el-table-column>
      <el-table-column label="操作人" prop="operator.realName" width="80" />
      <el-table-column label="领用人" prop="technician.realName" width="80" />
      <el-table-column label="工单" width="140">
        <template #default="{ row }">
          <el-link v-if="row.ticket" type="primary" @click="$router.push('/tickets/' + row.ticket.id)">{{ row.ticket.ticketNo }}</el-link>
        </template>
      </el-table-column>
      <el-table-column label="序列号" prop="serialNo" width="120" />
      <el-table-column label="备注" prop="remark" show-overflow-tooltip />
    </el-table>
    <el-pagination style="margin-top: 16px; justify-content: flex-end" v-model:current-page="page" :total="total" :page-size="20" layout="total, prev, pager, next" @current-change="loadData" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { inventoryApi } from '@/api';
import dayjs from 'dayjs';

const loading = ref(false);
const list = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const type = ref('');
const dateRange = ref<any>(null);

const typeMap: Record<string, {text:string;type:string}> = {
  INBOUND: { text: '入库', type: 'success' }, OUTBOUND: { text: '领用出库', type: 'warning' },
  RETURN: { text: '退还入库', type: 'info' }, USE: { text: '确认使用', type: 'danger' }, ADJUST: { text: '盘点调整', type: '' },
};
const typeText = (t: string) => typeMap[t]?.text || t;
const typeTag = (t: string) => typeMap[t]?.type || '';

const loadData = async () => {
  loading.value = true;
  try {
    const params: any = { page: page.value, pageSize: 20 };
    if (type.value) params.type = type.value;
    if (dateRange.value) {
      params.startDate = dayjs(dateRange.value[0]).format('YYYY-MM-DD');
      params.endDate = dayjs(dateRange.value[1]).format('YYYY-MM-DD');
    }
    const res = await inventoryApi.transactions(params);
    list.value = res.data.list;
    total.value = res.data.total;
  } finally { loading.value = false; }
};

onMounted(loadData);
</script>
