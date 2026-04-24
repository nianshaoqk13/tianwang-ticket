<template>
  <el-card class="card-container" style="max-width: 900px">
    <template #header><span>创建工单</span></template>
    <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
      <!-- 工单标题 - 带设备联想搜索 -->
      <el-form-item label="工单标题" prop="title">
        <el-autocomplete
          v-model="form.title"
          :fetch-suggestions="searchDevices"
          placeholder="输入设备名称或编号搜索"
          :trigger-on-focus="true"
          @select="onDeviceSelect"
          style="width: 100%"
          :debounce="300"
        >
          <template #default="{ item }">
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span>{{ item.name }}</span>
              <span style="color: #909399; font-size: 12px">{{ item.code }}</span>
            </div>
          </template>
        </el-autocomplete>
        <div v-if="selectedDevice" style="margin-top: 4px; color: #67c23a; font-size: 12px">
          ✓ 已关联设备: {{ selectedDevice.name }} ({{ selectedDevice.code }}) - {{ selectedDevice.location || '无位置' }}
        </div>
      </el-form-item>

      <!-- 昨日工单提示卡片 -->
      <el-alert
        v-if="yesterdayTickets.length > 0"
        :title="'该设备昨日有 ' + yesterdayTickets.length + ' 条工单记录，已自动填充上次回单内容'"
        type="warning"
        show-icon
        :closable="true"
        style="margin-bottom: 16px"
      >
        <div style="font-size: 12px; color: #909399; margin-top: 4px">
          <div v-for="t in yesterdayTickets" :key="t.id" style="margin-top: 4px">
            · {{ t.ticketNo }} {{ t.title }}
            <span v-if="t.solution" style="color: #67c23a">（已有回单）</span>
          </div>
        </div>
      </el-alert>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="工单类型" prop="type">
            <el-select v-model="form.type" style="width: 100%" @change="onTypeChange">
              <el-option label="故障维修" value="FAULT_REPAIR" />
              <el-option label="定期维护" value="REGULAR_MAINT" />
              <el-option label="紧急抢修" value="EMERGENCY" />
              <el-option label="巡检" value="INSPECTION" />
              <el-option label="升级改造" value="UPGRADE" />
              <el-option label="新建建设" value="NEW_BUILD" />
              <el-option label="其他" value="OTHER" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="优先级" prop="priority">
            <el-select v-model="form.priority" style="width: 100%">
              <el-option label="低" value="LOW" /><el-option label="普通" value="NORMAL" />
              <el-option label="高" value="HIGH" /><el-option label="紧急" value="URGENT" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="截止时间">
            <el-date-picker v-model="form.deadline" type="datetime" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 新建工单提示 -->
      <el-alert v-if="form.type === 'NEW_BUILD'" title="建设工单创建后将进入4步流程: 基础 → 放线 → 立杆 → 设备安装调试" type="info" show-icon :closable="false" style="margin-bottom: 16px" />

      <el-form-item label="问题描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="6" placeholder="请详细描述问题或建设需求" />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">提交工单</el-button>
        <el-button @click="$router.back()">取消</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { ticketApi, deviceApi, userApi } from '@/api';
import { ElMessage } from 'element-plus';

const router = useRouter();
const formRef = ref();
const submitting = ref(false);
const selectedDevice = ref<any>(null);
const yesterdayTickets = ref<any[]>([]);

const form = reactive({
  title: '',
  type: 'FAULT_REPAIR',
  priority: 'NORMAL', assigneeId: '',
  deviceId: '',
  description: '',
  deadline: '',
});

const rules = {
  title: [{ required: true, message: '请输入工单标题' }],
  description: [{ required: true, message: '请输入描述' }],
};

// 设备联想搜索
async function searchDevices(query: string, cb: (data: any[]) => void) {
  if (!query || query.length < 1) { cb([]); return; }
  try {
    const res = await deviceApi.search(query);
    cb(res.data || []);
  } catch { cb([]); }
}

async function onDeviceSelect(item: any) {
  form.title = item.name;
  form.deviceId = item.id;
  selectedDevice.value = item;

  // 查询昨日工单
  await checkYesterdayTickets(item.id);
}

async function checkYesterdayTickets(deviceId: string) {
  yesterdayTickets.value = [];
  if (!deviceId) return;
  try {
    const res = await ticketApi.getYesterdayTickets(deviceId);
    const tickets = res.data || [];
    if (tickets.length === 0) return;

    yesterdayTickets.value = tickets;

    // 自动填充 description
    const parts: string[] = [];
    for (const t of tickets) {
      const ref = '【昨日回单参考 - ' + t.ticketNo + '】';
      if (t.solution) {
        parts.push(ref + '\n' + t.solution);
      } else if (t.description) {
        parts.push(ref + '\n' + t.description);
      }
    }

    if (parts.length > 0) {
      const appendix = '\n\n' + parts.join('\n\n');
      if (!form.description) {
        // description 为空，用昨日工单内容填充
        const first = tickets[0];
        form.description = (first.description || first.title) + appendix;
      } else {
        // 追加昨日回单参考
        form.description = form.description + appendix;
      }
    }
  } catch (e) {
    // 静默失败
  }
}

function onTypeChange(val: string) {
  if (val === 'NEW_BUILD') {
    form.priority = 'NORMAL';
  }
}

async function handleSubmit() {
  await formRef.value?.validate();
  submitting.value = true;
  try {
    const payload: any = { ...form, deadline: form.deadline || undefined };
    if (!payload.deviceId) delete payload.deviceId;
    await ticketApi.create(payload);
    ElMessage.success('工单创建成功');
    router.push('/tickets/list');
  } finally { submitting.value = false; }
}
</script>
