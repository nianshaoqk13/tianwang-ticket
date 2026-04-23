<template>
  <div v-loading="loading" v-if="ticket">
    <el-card class="card-container">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: flex-start">
          <div>
            <h2 style="margin: 0">{{ ticket.title }}</h2>
            <div style="margin-top: 8px; display: flex; gap: 8px; align-items: center">
              <span style="color: #909399">{{ ticket.ticketNo }}</span>
              <el-tag :type="statusType(ticket.status)" size="small">{{ statusText(ticket.status) }}</el-tag>
              <el-tag :type="priorityType(ticket.priority)" size="small" effect="plain">{{ priorityText(ticket.priority) }}</el-tag>
            </div>
          </div>
          <el-space>
            <el-button v-if="ticket.status === 'PENDING' && userStore.isManager" type="primary" @click="showAssign">指派</el-button>
            <el-button v-if="ticket.status === 'ASSIGNED' && ticket.assigneeId === userStore.userInfo?.id" type="primary" @click="handleStart">开始处理</el-button>
            <el-button v-if="ticket.status === 'IN_PROGRESS' && ticket.assigneeId === userStore.userInfo?.id" type="primary" @click="showComplete">提交完成</el-button>
            <el-button v-if="['ASSIGNED', 'IN_PROGRESS'].includes(ticket.status) && userStore.isManager" type="warning" @click="showTransfer">转单</el-button>
            <el-button v-if="ticket.status === 'PENDING_REVIEW' && userStore.isManager" type="primary" @click="handleClose">关闭工单</el-button>
            <el-button @click="$router.back()">返回</el-button>
          </el-space>
        </div>
      </template>

      <el-descriptions :column="3" border size="small">
        <el-descriptions-item label="类型">{{ typeText(ticket.type) }}</el-descriptions-item>
        <el-descriptions-item label="创建人">{{ ticket.creator?.realName }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ dayjs(ticket.createdAt).format('YYYY-MM-DD HH:mm') }}</el-descriptions-item>
        <el-descriptions-item label="指派人">{{ ticket.assignee?.realName || '未指派' }}</el-descriptions-item>
        <el-descriptions-item label="关联设备">{{ ticket.device ? `${ticket.device.code} - ${ticket.device.name}` : '无' }}</el-descriptions-item>
        <el-descriptions-item label="截止时间">{{ ticket.deadline ? dayjs(ticket.deadline).format('YYYY-MM-DD HH:mm') : '无' }}</el-descriptions-item>
        <el-descriptions-item v-if="ticket.solution" label="处理方案" :span="3">{{ ticket.solution }}</el-descriptions-item>
      </el-descriptions>

      <el-divider />
      <h4>问题描述</h4>
      <p style="white-space: pre-wrap; color: #606266">{{ ticket.description }}</p>

      <!-- 附件/照片 -->
      <template v-if="ticket.attachments?.length">
        <el-divider />
        <h4>附件/照片</h4>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px">
          <el-image
            v-for="a in ticket.attachments"
            :key="a.id"
            :src="a.filePath"
            :preview-src-list="ticket.attachments.map((x: any) => x.filePath)"
            style="width: 120px; height: 120px"
            fit="cover"
          />
        </div>
      </template>

      <!-- 建设工单步骤进度 -->
      <template v-if="ticket.type === 'NEW_BUILD'">
        <el-divider />
        <h4>建设进度</h4>
        <el-steps :active="ticket.currentStep || 0" finish-status="success" align-center style="margin: 20px 0">
          <el-step title="基础" :description="ticket.step1At ? dayjs(ticket.step1At).format('MM-DD HH:mm') : (ticket.step1Status === 'pending' ? '待处理' : '')" @click="showStepDetail(1)" style="cursor: pointer" />
          <el-step title="放线" :description="ticket.step2At ? dayjs(ticket.step2At).format('MM-DD HH:mm') : (ticket.step2Status === 'pending' ? '待处理' : '')" @click="showStepDetail(2)" style="cursor: pointer" />
          <el-step title="立杆" :description="ticket.step3At ? dayjs(ticket.step3At).format('MM-DD HH:mm') : (ticket.step3Status === 'pending' ? '待处理' : '')" @click="showStepDetail(3)" style="cursor: pointer" />
          <el-step title="安装调试" :description="ticket.step4At ? dayjs(ticket.step4At).format('MM-DD HH:mm') : (ticket.step4Status === 'pending' ? '待处理' : '')" @click="showStepDetail(4)" style="cursor: pointer" />
        </el-steps>

        <!-- 步骤详情 -->
        <el-row :gutter="16" v-if="ticket.step1BracketType || ticket.step1FlangeType || ticket.step1BoxDirection || ticket.step2CableMeters || ticket.step2PowerType || ticket.step4IpAddress">
          <el-col :span="6" v-if="ticket.step1BracketType"><el-statistic title="支臂类型" :value="ticket.step1BracketType" /></el-col>
          <el-col :span="6" v-if="ticket.step1FlangeType"><el-statistic title="法兰类型" :value="ticket.step1FlangeType" /></el-col>
          <el-col :span="6" v-if="ticket.step1BoxDirection"><el-statistic title="箱子方向" :value="ticket.step1BoxDirection" /></el-col>
        </el-row>
        <el-row :gutter="16" v-if="ticket.step2CableMeters || ticket.step2PowerType || ticket.step4IpAddress" style="margin-top: 8px">
          <el-col :span="6" v-if="ticket.step2CableMeters"><el-statistic title="放线(米)" :value="ticket.step2CableMeters" /></el-col>
          <el-col :span="6" v-if="ticket.step2PowerType">
            <div style="text-align: center; padding: 10px 0"><div style="color: #909399; font-size: 12px">搭电方式</div><div style="font-size: 20px; margin-top: 4px">{{ ticket.step2PowerType === 'open_meter' ? '开表' : ticket.step2PowerType === 'negotiate' ? '协商用电' : '其他' }}</div></div>
          </el-col>
          <el-col :span="6" v-if="ticket.step2MeterNo"><el-statistic title="表号" :value="ticket.step2MeterNo" /></el-col>
          <el-col :span="6" v-if="ticket.step4IpAddress"><el-statistic title="IP地址" :value="ticket.step4IpAddress" /></el-col>
        </el-row>

        <!-- 各步骤照片 -->
        <template v-if="parsedPhotos(ticket.step1Photos)?.length">
          <h5 style="margin: 16px 0 8px; color: #606266">步骤1 - 基础照片</h5>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <el-image v-for="(p, i) in parsedPhotos(ticket.step1Photos)" :key="i" :src="p" :preview-src-list="parsedPhotos(ticket.step1Photos)" :initial-index="i" style="width: 120px; height: 120px" fit="cover" />
          </div>
        </template>
        <template v-if="parsedPhotos(ticket.step2Photos)?.length">
          <h5 style="margin: 16px 0 8px; color: #606266">步骤2 - 放线照片</h5>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <el-image v-for="(p, i) in parsedPhotos(ticket.step2Photos)" :key="i" :src="p" :preview-src-list="parsedPhotos(ticket.step2Photos)" :initial-index="i" style="width: 120px; height: 120px" fit="cover" />
          </div>
        </template>
        <template v-if="parsedPhotos(ticket.step3Photos)?.length">
          <h5 style="margin: 16px 0 8px; color: #606266">步骤3 - 立杆照片</h5>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <el-image v-for="(p, i) in parsedPhotos(ticket.step3Photos)" :key="i" :src="p" :preview-src-list="parsedPhotos(ticket.step3Photos)" :initial-index="i" style="width: 120px; height: 120px" fit="cover" />
          </div>
        </template>
        <template v-if="parsedPhotos(ticket.step4Photos)?.length">
          <h5 style="margin: 16px 0 8px; color: #606266">步骤4 - 安装调试照片</h5>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <el-image v-for="(p, i) in parsedPhotos(ticket.step4Photos)" :key="i" :src="p" :preview-src-list="parsedPhotos(ticket.step4Photos)" :initial-index="i" style="width: 120px; height: 120px" fit="cover" />
          </div>
        </template>
      </template>
    </el-card>

    <el-card class="card-container" style="margin-top: 16px">
      <template #header><span>处理记录</span></template>
      <el-timeline>
        <el-timeline-item v-for="c in ticket.comments" :key="c.id" :timestamp="dayjs(c.createdAt).format('YYYY-MM-DD HH:mm')" placement="top">
          <el-card shadow="never">
            <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 8px">
              <el-avatar :size="28">{{ c.user?.realName?.charAt(0) }}</el-avatar>
              <b>{{ c.user?.realName }}</b>
            </div>
            <p>{{ c.content }}</p>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      <el-divider />
      <div style="display: flex; gap: 12px">
        <el-input v-model="commentText" placeholder="添加评论..." type="textarea" :rows="2" />
        <el-button type="primary" :disabled="!commentText" @click="submitComment">发表</el-button>
      </div>
    </el-card>

    <el-dialog v-model="assignVisible" title="指派工单" width="400px">
      <el-select v-model="assigneeId" placeholder="选择维护人员" style="width: 100%"><el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" /></el-select>
      <template #footer><el-button @click="assignVisible = false">取消</el-button><el-button type="primary" @click="confirmAssign">确认</el-button></template>
    </el-dialog>

    <el-dialog v-model="completeVisible" title="提交完成" width="500px">
      <el-input v-model="solution" type="textarea" :rows="4" placeholder="描述处理方案和结果" />
      <template #footer><el-button @click="completeVisible = false">取消</el-button><el-button type="primary" @click="confirmComplete">提交</el-button></template>
    </el-dialog>

    <el-dialog v-model="transferVisible" title="转单" width="450px">
      <el-form label-width="80px">
        <el-form-item label="转给">
          <el-select v-model="transferAssigneeId" placeholder="选择维护人员" style="width: 100%">
            <el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="转单原因">
          <el-input v-model="transferReason" type="textarea" :rows="3" placeholder="填写转单原因（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="transferVisible = false">取消</el-button>
        <el-button type="warning" @click="confirmTransfer" :disabled="!transferAssigneeId">确认转单</el-button>
      </template>
    </el-dialog>

    <!-- 步骤详情弹窗 -->
    <el-dialog v-model="stepDetailVisible" :title="stepDetailTitle" width="600px">
      <template v-if="stepDetailData">
        <el-descriptions :column="1" border size="small">
          <template v-if="stepDetailStep === 1">
            <el-descriptions-item label="完成状态">{{ stepDetailData.status === 'completed' ? '基础完成' : '无需基础' }}</el-descriptions-item>
            <el-descriptions-item label="支臂类型">{{ stepDetailData.bracketType || '—' }}</el-descriptions-item>
            <el-descriptions-item label="法兰类型">{{ stepDetailData.flangeType || '—' }}</el-descriptions-item>
            <el-descriptions-item label="箱子方向">{{ stepDetailData.boxDirection || '—' }}</el-descriptions-item>
            <el-descriptions-item label="备注">{{ stepDetailData.remark || '无' }}</el-descriptions-item>
            <el-descriptions-item label="完成时间">{{ stepDetailData.at ? dayjs(stepDetailData.at).format('YYYY-MM-DD HH:mm') : '—' }}</el-descriptions-item>
          </template>
          <template v-if="stepDetailStep === 2">
            <el-descriptions-item label="放线米数">{{ stepDetailData.cableMeters }} 米</el-descriptions-item>
            <el-descriptions-item label="搭电方式">{{ stepDetailData.powerType === 'open_meter' ? '开表' : stepDetailData.powerType === 'negotiate' ? '协商用电' : '其他' }}</el-descriptions-item>
            <el-descriptions-item v-if="stepDetailData.meterNo" label="表号">{{ stepDetailData.meterNo }}</el-descriptions-item>
            <el-descriptions-item v-if="stepDetailData.contactName" label="联系人">{{ stepDetailData.contactName }} {{ stepDetailData.contactPhone }}</el-descriptions-item>
            <el-descriptions-item label="备注">{{ stepDetailData.remark || '无' }}</el-descriptions-item>
            <el-descriptions-item label="完成时间">{{ stepDetailData.at ? dayjs(stepDetailData.at).format('YYYY-MM-DD HH:mm') : '—' }}</el-descriptions-item>
          </template>
          <template v-if="stepDetailStep === 3">
            <el-descriptions-item label="立杆类型">{{ stepDetailData.poleTypeLabel }}</el-descriptions-item>
            <el-descriptions-item v-if="stepDetailData.poleCircumference" label="抱杆周长">{{ stepDetailData.poleCircumference }} cm</el-descriptions-item>
            <el-descriptions-item v-if="stepDetailData.armLength" label="支臂长度">{{ stepDetailData.armLength }} m</el-descriptions-item>
            <el-descriptions-item label="备注">{{ stepDetailData.remark || '无' }}</el-descriptions-item>
            <el-descriptions-item label="完成时间">{{ stepDetailData.at ? dayjs(stepDetailData.at).format('YYYY-MM-DD HH:mm') : '—' }}</el-descriptions-item>
          </template>
          <template v-if="stepDetailStep === 4">
            <el-descriptions-item label="IP地址">{{ stepDetailData.ipAddress }}</el-descriptions-item>
            <el-descriptions-item label="完成时间">{{ stepDetailData.at ? dayjs(stepDetailData.at).format('YYYY-MM-DD HH:mm') : '—' }}</el-descriptions-item>
          </template>
        </el-descriptions>
        <div v-if="stepDetailData.photos?.length" style="margin-top: 16px">
          <h5 style="color: #606266; margin-bottom: 8px">现场照片</h5>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <el-image v-for="(p, i) in stepDetailData.photos" :key="i" :src="p" :preview-src-list="stepDetailData.photos" :initial-index="i" style="width: 120px; height: 120px" fit="cover" />
          </div>
        </div>
      </template>
      <el-empty v-else description="该步骤尚未完成" :image-size="60" />
    </el-dialog>
  </div>

  <!-- 操作日志 -->
  <el-card style="margin-top: 16px" header="操作日志">
    <el-timeline v-if="logs.length > 0">
      <el-timeline-item
        v-for="log in logs"
        :key="log.id"
        :timestamp="dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss')"
        placement="top"
      >
        <el-text>{{ log.user?.realName }}</el-text>
        <el-tag size="small" style="margin: 0 8px" effect="plain">{{ actionText(log.action) }}</el-tag>
        <el-text type="info" v-if="log.remark">{{ log.remark }}</el-text>
      </el-timeline-item>
    </el-timeline>
    <el-empty v-else description="暂无操作记录" :image-size="60" />
  </el-card>

</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ticketApi, userApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';

const route = useRoute();
const userStore = useUserStore();
const ticket = ref<any>(null);
const logs = ref<any[]>([]);
const loading = ref(false);
const commentText = ref('');
const assignVisible = ref(false);
const assigneeId = ref('');
const technicians = ref<any[]>([]);
const completeVisible = ref(false);
const solution = ref('');
const transferVisible = ref(false);
const transferAssigneeId = ref('');
const transferReason = ref('');
const stepDetailVisible = ref(false);
const stepDetailStep = ref(1);
const stepDetailTitle = ref('');
const stepDetailData = ref<any>(null);

const statusMap: Record<string, any> = { PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' }, IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' }, COMPLETED: { text: '已完成', type: 'info' }, CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' } };
const priorityMap: Record<string, any> = { LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' }, HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' } };
const typeMap: Record<string, string> = { FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修', INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他' };

const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';
const typeText = (t: string) => typeMap[t] || t;

function parsedPhotos(raw: any): string[] {
  if (!raw) return [];
  let arr: string[] = [];
  if (typeof raw === 'string') { try { arr = JSON.parse(raw); } catch { return []; } }
  else if (Array.isArray(raw)) arr = raw;
  return arr.map(u => u.startsWith('http') ? u : u.startsWith('/') ? u : '/' + u);
}

async function loadDetail() {
  loading.value = true;
  try { ticket.value = (await ticketApi.detail(route.params.id as string)).data; }
  finally { loading.value = false;
    loadLogs(); }
}

async function submitComment() {
  if (!commentText.value) return;
  await ticketApi.addComment(ticket.value.id, { content: commentText.value });
  commentText.value = '';
  ElMessage.success('评论成功');
  loadDetail();
}

function showAssign() { assigneeId.value = ''; assignVisible.value = true; if (!technicians.value.length) userApi.technicians().then(r => technicians.value = r.data); }
async function confirmAssign() { if (!assigneeId.value) return; await ticketApi.assign(ticket.value.id, assigneeId.value); ElMessage.success('指派成功'); assignVisible.value = false; loadDetail(); }
async function handleStart() { await ticketApi.start(ticket.value.id); ElMessage.success('已开始处理'); loadDetail(); }
function showComplete() { solution.value = ''; completeVisible.value = true; }
async function confirmComplete() { if (!solution.value) return; await ticketApi.complete(ticket.value.id, { solution: solution.value }); ElMessage.success('已提交'); completeVisible.value = false; loadDetail(); }
function handleClose() { ElMessageBox.confirm('确认关闭？', '提示', { type: 'warning' }).then(async () => { await ticketApi.close(ticket.value.id); ElMessage.success('已关闭'); loadDetail(); }); }

function showTransfer() {
  transferAssigneeId.value = '';
  transferReason.value = '';
  transferVisible.value = true;
  if (!technicians.value.length) userApi.technicians().then(r => technicians.value = r.data);
}
async function confirmTransfer() {
  if (!transferAssigneeId.value) return;
  if (transferAssigneeId.value === ticket.value.assigneeId) { ElMessage.warning('不能转给当前指派人'); return; }
  await ticketApi.transfer(ticket.value.id, transferAssigneeId.value, transferReason.value);
  ElMessage.success('转单成功');
  transferVisible.value = false;
  loadDetail();
}

function showStepDetail(step: number) {
  if (!ticket.value) return;
  stepDetailStep.value = step;
  stepDetailTitle.value = '步骤' + step + ' — ' + ['基础', '放线', '立杆', '安装调试'][step - 1];

  const t = ticket.value;
  const photos = (raw: any): string[] => {
    if (!raw) return [];
    let arr: string[] = [];
    if (typeof raw === 'string') { try { arr = JSON.parse(raw); } catch { return []; } }
    else if (Array.isArray(raw)) arr = raw;
    return arr.map((u: string) => u.startsWith('http') ? u : u.startsWith('/') ? u : '/' + u);
  };

  switch (step) {
    case 1:
      stepDetailData.value = t.step1Status ? {
        status: t.step1Status,
        remark: t.step1Remark,
        bracketType: t.step1BracketType,
        flangeType: t.step1FlangeType,
        boxDirection: t.step1BoxDirection,
        photos: photos(t.step1Photos),
        at: t.step1At,
      } : null;
      break;
    case 2:
      stepDetailData.value = t.step2Status ? {
        cableMeters: t.step2CableMeters,
        powerType: t.step2PowerType,
        meterNo: t.step2MeterNo,
        contactName: t.step2ContactName,
        contactPhone: t.step2ContactPhone,
        remark: t.step2Remark,
        photos: photos(t.step2Photos),
        at: t.step2At,
      } : null;
      break;
    case 3:
      stepDetailData.value = t.step3Status ? {
        poleTypeLabel: t.step3Status === 'skipped' ? '无需立杆' : (t.step3Status === 'baogan' ? '抱杆' : (t.step3Status === 'bigua' ? '壁挂' : '立杆完成')),
        poleCircumference: t.step3PoleCircumference,
        armLength: t.step3ArmLength,
        remark: t.step3Remark,
        photos: photos(t.step3Photos),
        at: t.step3At,
      } : null;
      break;
    case 4:
      stepDetailData.value = t.step4Status ? {
        ipAddress: t.step4IpAddress,
        photos: photos(t.step4Photos),
        at: t.step4At,
      } : null;
      break;
  }
}

onMounted(loadDetail);
</script>


