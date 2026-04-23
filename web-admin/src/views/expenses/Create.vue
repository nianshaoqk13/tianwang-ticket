<template>
  <div>
    <el-card class="card-container">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="font-weight: 600; font-size: 16px">📝 新建报销单</span>
          <el-button @click="$router.back()">返回</el-button>
        </div>
      </template>

      <el-form :model="form" label-width="80px" style="max-width: 800px">
        <el-form-item label="标题" required>
          <el-input v-model="form.title" placeholder="例：4月广安区维修费用报销" />
        </el-form-item>
        <el-form-item label="关联工单">
          <el-input v-model="form.ticketNo" placeholder="可选，输入工单号" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>

      <el-divider>费用明细</el-divider>

      <div v-for="(item, idx) in form.items" :key="idx" style="display: grid; grid-template-columns: 140px 120px 1fr 120px 40px; gap: 10px; margin-bottom: 12px; align-items: center">
        <el-select v-model="item.category" placeholder="类型">
          <el-option v-for="c in categories" :key="c.value" :label="c.label" :value="c.value" />
        </el-select>
        <el-input-number v-model="item.amount" :min="0" :precision="2" :step="10" placeholder="金额" />
        <el-input v-model="item.description" placeholder="说明" />
        <el-date-picker v-model="item.expenseDate" type="date" placeholder="日期" value-format="YYYY-MM-DD" style="width: 100%" />
        <el-button type="danger" :icon="Delete" circle @click="form.items.splice(idx, 1)" />
      </div>

      <el-button type="dashed" @click="addItem" style="width: 100%; margin-top: 8px">
        <el-icon><Plus /></el-icon> 添加费用项
      </el-button>

      <div style="text-align: right; margin-top: 20px; padding: 16px; background: #fafafa; border-radius: 8px">
        <span style="font-size: 14px; color: #8c8c8c">合计：</span>
        <span style="font-size: 24px; font-weight: 700; color: #f5222d">¥{{ totalAmount.toFixed(2) }}</span>
      </div>

      <div style="text-align: right; margin-top: 16px">
        <el-button @click="$router.back()">取消</el-button>
        <el-button type="primary" @click="saveDraft" :loading="saving">保存草稿</el-button>
        <el-button type="success" @click="saveAndSubmit" :loading="saving">保存并提交</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { expenseApi } from '@/api';
import { ElMessage } from 'element-plus';
import { Delete } from '@element-plus/icons-vue';

const router = useRouter();
const saving = ref(false);
const categories = ref<any[]>([]);

const form = reactive({
  title: '',
  ticketNo: '',
  remark: '',
  items: [
    { category: 'TRAVEL', amount: 0, description: '', expenseDate: new Date().toISOString().slice(0, 10), receiptPhoto: '', location: '' },
  ],
});

const totalAmount = computed(() => form.items.reduce((s, i) => s + (i.amount || 0), 0));

function addItem() {
  form.items.push({ category: 'TRAVEL', amount: 0, description: '', expenseDate: new Date().toISOString().slice(0, 10), receiptPhoto: '', location: '' });
}

async function saveDraft() {
  if (!form.title) return ElMessage.warning('请填写标题');
  if (form.items.length === 0) return ElMessage.warning('请添加至少一项费用');
  saving.value = true;
  try {
    await expenseApi.create(form);
    ElMessage.success('已保存');
    router.push('/expenses/list');
  } finally { saving.value = false; }
}

async function saveAndSubmit() {
  if (!form.title) return ElMessage.warning('请填写标题');
  if (form.items.some(i => !i.amount || i.amount <= 0)) return ElMessage.warning('请填写所有费用金额');
  saving.value = true;
  try {
    const res = await expenseApi.create(form);
    await expenseApi.submit(res.data.id);
    ElMessage.success('已保存并提交');
    router.push('/expenses/list');
  } finally { saving.value = false; }
}

onMounted(async () => {
  const res = await expenseApi.categories();
  categories.value = res.data;
});
</script>
