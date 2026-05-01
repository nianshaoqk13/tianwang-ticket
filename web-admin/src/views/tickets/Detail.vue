<template>
  <div v-loading="loading" v-if="ticket" class="ticket-detail-page">
    <!-- 渐变状态头部 -->
    <div class="detail-header" :class="'header-' + ticket.status.toLowerCase().replace('_', '-')">
      <div class="header-top">
        <span class="header-no">{{ ticket.ticketNo }}</span>
        <div class="header-tags">
          <span class="header-tag">{{ statusText(ticket.status) }}</span>
          <span class="header-tag header-tag-priority">{{ priorityText(ticket.priority) }}</span>
        </div>
      </div>
      <h1 class="header-title">{{ ticket.title }}</h1>
      <div class="header-meta">
        <span>{{ typeText(ticket.type) }}</span>
        <span class="header-dot">·</span>
        <span>{{ ticket.creator?.realName || '未知' }} 创建</span>
        <span class="header-dot">·</span>
        <span>{{ dayjs(ticket.createdAt).format('YYYY-MM-DD HH:mm') }}</span>
      </div>
    </div>

    <!-- 操作按钮栏 -->
    <div class="action-strip">
      <el-button v-if="ticket.status === 'PENDING' && userStore.isManager" type="primary" @click="showAssign">
        <el-icon><User /></el-icon> 指派
      </el-button>
      <el-button v-if="ticket.status === 'ASSIGNED' && (ticket.assigneeId === userStore.userInfo?.id || userStore.userInfo?.permissionGroup)" type="primary" @click="handleStart">
        <el-icon><VideoPlay /></el-icon> 开始处理
      </el-button>
      <el-button v-if="ticket.status === 'IN_PROGRESS' && (ticket.assigneeId === userStore.userInfo?.id || userStore.userInfo?.permissionGroup)" type="success" @click="showComplete">
        <el-icon><CircleCheck /></el-icon> 提交完成
      </el-button>
      <el-button v-if="['ASSIGNED', 'IN_PROGRESS'].includes(ticket.status) && userStore.isManager" type="warning" @click="showTransfer">
        <el-icon><Switch /></el-icon> 转单
      </el-button>
      <el-button v-if="!ticket.helpNeeded && ['ASSIGNED', 'IN_PROGRESS'].includes(ticket.status) && (ticket.assigneeId === userStore.userInfo?.id || userStore.isManager)" type="danger" plain @click="requestHelp"><el-icon><Warning /></el-icon> 请求协助</el-button>
      <el-button v-if="ticket.helpNeeded && (ticket.assigneeId === userStore.userInfo?.id || userStore.isManager)" type="info" plain @click="cancelHelp">取消协助</el-button>
      <el-button v-if="ticket.status === 'PENDING_REVIEW' && userStore.isManager" type="primary" @click="handleClose">
        <el-icon><CircleCheck /></el-icon> 关闭工单
      </el-button>
      <el-button v-if="['CLOSED','COMPLETED','PENDING_REVIEW','IN_PROGRESS'].includes(ticket.status)" type="primary" plain @click="showEditSolution">
        <el-icon><Edit /></el-icon> 处理方案
      </el-button>
      <el-button @click="$router.back()" class="back-btn">
        <el-icon><Back /></el-icon> 返回
      </el-button>
    </div>

    <!-- 协助求助提示 -->
    <el-alert v-if="ticket.helpNeeded" type="warning" :closable="false" show-icon style="margin-bottom:16px;border-radius:12px">
      <template #title>🆘 正在请求协助 <span v-if="ticket.helpReason" style="font-weight:400;color:#666">— {{ ticket.helpReason }}</span></template>
    </el-alert>

    <!-- 信息卡片 -->
    <div class="info-cards">
      <div class="info-card">
        <div class="info-item">
          <span class="info-icon">📋</span>
          <div class="info-content">
            <span class="info-label">类型</span>
            <span class="info-value">{{ typeText(ticket.type) }}</span>
          </div>
        </div>
        <div class="info-item">
          <span class="info-icon">👤</span>
          <div class="info-content">
            <span class="info-label">指派人</span>
            <span class="info-value">{{ ticket.assignee?.realName || '未指派' }}</span>
          </div>
        </div>
        <div class="info-item" v-if="ticket.deadline">
          <span class="info-icon">⏰</span>
          <div class="info-content">
            <span class="info-label">截止时间</span>
            <span class="info-value">{{ dayjs(ticket.deadline).format('YYYY-MM-DD HH:mm') }}</span>
          </div>
        </div>
      </div>
      <div class="info-card">
        <div class="info-item">
          <span class="info-icon">📹</span>
          <div class="info-content">
            <span class="info-label">关联设备</span>
            <span class="info-value">{{ ticket.device ? ticket.device.code + ' - ' + ticket.device.name : '无' }}</span>
          </div>
        </div>
        <div class="info-item" v-if="ticket.solution">
          <span class="info-icon">✅</span>
          <div class="info-content">
            <span class="info-label">处理方案</span>
            <span class="info-value">{{ ticket.solution }}</span>
          </div>
        </div>
        <div class="info-item" v-if="!ticket.solution && ['CLOSED','COMPLETED','PENDING_REVIEW','IN_PROGRESS'].includes(ticket.status)">
          <span class="info-icon">📝</span>
          <div class="info-content">
            <span class="info-label">处理方案</span>
            <span class="info-value" style="color:#bfbfbf;cursor:pointer" @click="showEditSolution">点击添加处理方案</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 问题描述 -->
    <el-card class="card-container section-card" v-if="ticket.description">
      <template #header>
        <span class="section-header">📝 问题描述</span>
      </template>
      <p class="desc-text">{{ ticket.description }}</p>
    </el-card>

    <!-- 附件/照片 -->
    <el-card class="card-container section-card" v-if="ticket.attachments?.length">
      <template #header>
        <span class="section-header">📷 现场照片 <el-tag size="small" type="info">{{ ticket.attachments.length }} 张</el-tag></span>
      </template>
      <div class="photo-gallery">
        <div v-for="a in ticket.attachments" :key="a.id" class="gallery-img-wrap" @click="openViewer(attachmentUrls, a.filePath)">
          <el-image :src="a.filePath" class="gallery-img" fit="cover" />
        </div>
      </div>
    </el-card>

    <!-- 建设工单步骤进度 -->
    <el-card class="card-container section-card" v-if="ticket.type === 'NEW_BUILD'">
      <template #header>
        <span class="section-header">🏗️ 建设进度</span>
      </template>
      <el-steps :active="ticket.currentStep || 0" finish-status="success" align-center style="margin: 20px 0">
        <el-step title="基础" :description="ticket.step1At ? dayjs(ticket.step1At).format('MM-DD HH:mm') : (ticket.step1Status === 'pending' ? '待处理' : '')" @click="showStepDetail(1)" style="cursor: pointer" />
        <el-step title="放线" :description="ticket.step2At ? dayjs(ticket.step2At).format('MM-DD HH:mm') : (ticket.step2Status === 'pending' ? '待处理' : '')" @click="showStepDetail(2)" style="cursor: pointer" />
        <el-step title="立杆" :description="ticket.step3At ? dayjs(ticket.step3At).format('MM-DD HH:mm') : (ticket.step3Status === 'pending' ? '待处理' : '')" @click="showStepDetail(3)" style="cursor: pointer" />
        <el-step title="安装调试" :description="ticket.step4At ? dayjs(ticket.step4At).format('MM-DD HH:mm') : (ticket.step4Status === 'pending' ? '待处理' : '')" @click="showStepDetail(4)" style="cursor: pointer" />
      </el-steps>

      <!-- 步骤详情 -->
      <div class="step-details" v-if="ticket.step1BracketLength1 || ticket.step1BracketLength2 || ticket.step1BracketLength3 || ticket.step1FlangeType || ticket.step1BoxDirection || ticket.step2CableMeters || ticket.step2PowerType || ticket.step3PoleType || ticket.step4IpAddress">
        <!-- 步骤1：基础 -->
        <div class="step-block" v-if="ticket.step1BracketLength1 || ticket.step1BracketLength2 || ticket.step1BracketLength3 || ticket.step1FlangeType || ticket.step1BoxDirection">
          <div class="step-block-title">基础信息</div>
          <div class="step-grid">
            <div class="step-item" v-if="ticket.step1BracketLength1"><span class="step-label">支臂1</span><span class="step-value">{{ ticket.step1BracketLength1 }}m</span></div>
            <div class="step-item" v-if="ticket.step1BracketLength2"><span class="step-label">支臂2</span><span class="step-value">{{ ticket.step1BracketLength2 }}m</span></div>
            <div class="step-item" v-if="ticket.step1BracketLength3"><span class="step-label">支臂3</span><span class="step-value">{{ ticket.step1BracketLength3 }}m</span></div>
            <div class="step-item" v-if="ticket.step1FlangeType"><span class="step-label">法兰类型</span><span class="step-value">{{ ticket.step1FlangeType }}</span></div>
            <div class="step-item" v-if="ticket.step1BoxDirection"><span class="step-label">箱子方向</span><span class="step-value">{{ ticket.step1BoxDirection }}</span></div>
          </div>
        </div>
        <!-- 步骤2：放线 -->
        <div class="step-block" v-if="ticket.step2CableMeters || ticket.step2PowerType || ticket.step2MeterNo || ticket.step2ContactName">
          <div class="step-block-title">放线信息</div>
          <div class="step-grid">
            <div class="step-item" v-if="ticket.step2CableMeters"><span class="step-label">放线米数</span><span class="step-value">{{ ticket.step2CableMeters }}m</span></div>
            <div class="step-item" v-if="ticket.step2PowerType"><span class="step-label">搭电方式</span><span class="step-value">{{ {open_meter:'开表',negotiate:'协商用电',other:'其他'}[ticket.step2PowerType] || ticket.step2PowerType }}</span></div>
            <div class="step-item" v-if="ticket.step2MeterNo"><span class="step-label">表号</span><span class="step-value">{{ ticket.step2MeterNo }}</span></div>
            <div class="step-item" v-if="ticket.step2ContactName"><span class="step-label">联系人</span><span class="step-value">{{ ticket.step2ContactName }}</span></div>
            <div class="step-item" v-if="ticket.step2ContactPhone"><span class="step-label">联系电话</span><span class="step-value">{{ ticket.step2ContactPhone }}</span></div>
          </div>
        </div>
        <!-- 步骤3：立杆 -->
        <div class="step-block" v-if="ticket.step3PoleType || ticket.step3PoleCircumference || ticket.step3ArmLength">
          <div class="step-block-title">立杆信息</div>
          <div class="step-grid">
            <div class="step-item" v-if="ticket.step3PoleType"><span class="step-label">杆型</span><span class="step-value">{{ ticket.step3PoleType }}</span></div>
            <div class="step-item" v-if="ticket.step3PoleCircumference"><span class="step-label">杆围</span><span class="step-value">{{ ticket.step3PoleCircumference }}cm</span></div>
            <div class="step-item" v-if="ticket.step3ArmLength"><span class="step-label">臂长</span><span class="step-value">{{ ticket.step3ArmLength }}m</span></div>
          </div>
        </div>
        <!-- 步骤4：安装调试 -->
        <div class="step-block" v-if="ticket.step4IpAddress">
          <div class="step-block-title">安装调试</div>
          <div class="step-grid">
            <div class="step-item"><span class="step-label">IP地址</span><span class="step-value">{{ ticket.step4IpAddress }}</span></div>
          </div>
        </div>
      </div>

      <!-- 各步骤照片 -->
      <template v-if="step1PhotoUrls.length">
        <h5 style="margin: 16px 0 8px; color: #606266">步骤1 - 基础照片</h5>
        <div class="photo-gallery">
          <div v-for="(p, i) in step1PhotoUrls" :key="i" class="gallery-img-wrap" @click="openViewer(step1PhotoUrls, p)">
            <el-image :src="p" class="gallery-img" fit="cover" />
          </div>
        </div>
      </template>
      <template v-if="step2PhotoUrls.length">
        <h5 style="margin: 16px 0 8px; color: #606266">步骤2 - 放线照片</h5>
        <div class="photo-gallery">
          <div v-for="(p, i) in step2PhotoUrls" :key="i" class="gallery-img-wrap" @click="openViewer(step2PhotoUrls, p)">
            <el-image :src="p" class="gallery-img" fit="cover" />
          </div>
        </div>
      </template>
      <template v-if="step3PhotoUrls.length">
        <h5 style="margin: 16px 0 8px; color: #606266">步骤3 - 立杆照片</h5>
        <div class="photo-gallery">
          <div v-for="(p, i) in step3PhotoUrls" :key="i" class="gallery-img-wrap" @click="openViewer(step3PhotoUrls, p)">
            <el-image :src="p" class="gallery-img" fit="cover" />
          </div>
        </div>
      </template>
      <template v-if="step4PhotoUrls.length">
        <h5 style="margin: 16px 0 8px; color: #606266">步骤4 - 安装调试照片</h5>
        <div class="photo-gallery">
          <div v-for="(p, i) in step4PhotoUrls" :key="i" class="gallery-img-wrap" @click="openViewer(step4PhotoUrls, p)">
            <el-image :src="p" class="gallery-img" fit="cover" />
          </div>
        </div>
      </template>
    </el-card>

    <!-- 处理记录 -->
    <el-card class="card-container section-card">
      <template #header>
        <span class="section-header">💬 处理记录 <el-tag size="small" type="info">{{ ticket.comments?.length || 0 }} 条</el-tag></span>
      </template>
      <div class="timeline-custom" v-if="ticket.comments?.length">
        <div class="timeline-item" v-for="c in ticket.comments" :key="c.id">
          <div class="timeline-dot">{{ c.user?.realName?.charAt(0) || '?' }}</div>
          <div class="timeline-content">
            <div class="timeline-header">
              <span class="timeline-user">{{ c.user?.realName }}</span>
              <span class="timeline-time">{{ dayjs(c.createdAt).format('MM-DD HH:mm') }}</span>
            </div>
            <p class="timeline-text">{{ c.content }}</p>
          </div>
        </div>
      </div>
      <el-empty v-else description="暂无处理记录" :image-size="60" />
      <el-divider />
      <div class="comment-box">
        <el-input v-model="commentText" placeholder="添加评论..." type="textarea" :rows="3" resize="none" />
        <el-button type="primary" :disabled="!commentText?.trim()" @click="submitComment" style="margin-top: 12px; width: 100%">
          <el-icon><Promotion /></el-icon> 发表评论
        </el-button>
      </div>
    </el-card>

    <!-- 操作日志 -->
    <el-card class="card-container section-card" v-if="logs.length > 0">
      <template #header>
        <span class="section-header">📋 操作日志</span>
      </template>
      <div class="log-list">
        <div class="log-item" v-for="log in logs" :key="log.id">
          <span class="log-time">{{ dayjs(log.createdAt).format('MM-DD HH:mm:ss') }}</span>
          <span class="log-user">{{ log.user?.realName }}</span>
          <el-tag size="small" effect="plain" class="log-action">{{ actionText(log.action) }}</el-tag>
          <span class="log-remark" v-if="log.remark">{{ log.remark }}</span>
        </div>
      </div>
    </el-card>

    <!-- 指派弹窗 -->
    <el-dialog v-model="assignVisible" title="指派工单" width="400px">
      <el-select v-model="assigneeId" placeholder="选择维护人员" style="width: 100%"><el-option v-for="t in technicians" :key="t.id" :label="t.realName" :value="t.id" /></el-select>
      <template #footer><el-button @click="assignVisible = false">取消</el-button><el-button type="primary" @click="confirmAssign">确认指派</el-button></template>
    </el-dialog>

    <!-- 提交完成弹窗 -->
    <el-dialog v-model="completeVisible" title="提交完成" width="500px">
      <el-input v-model="solution" type="textarea" :rows="4" placeholder="描述处理方案和结果" />
      <template #footer><el-button @click="completeVisible = false">取消</el-button><el-button type="primary" @click="confirmComplete">提交</el-button></template>
    </el-dialog>

    <!-- 转单弹窗 -->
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

    <!-- 编辑处理方案弹窗 -->
    <el-dialog v-model="editSolutionVisible" title="编辑处理方案" width="500px">
      <el-input v-model="editSolutionText" type="textarea" :rows="5" placeholder="输入处理方案，如：链路问题-已修复、无电-空开跳闸" />
      <template #footer>
        <el-button @click="editSolutionVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmEditSolution">保存</el-button>
      </template>
    </el-dialog>

    <!-- 步骤详情弹窗 -->
    <el-dialog v-model="stepDetailVisible" :title="stepDetailTitle" width="600px">
      <template v-if="stepDetailData">
        <el-descriptions :column="1" border size="small">
          <template v-if="stepDetailStep === 1">
            <el-descriptions-item label="完成状态">{{ stepDetailData.status === 'completed' ? '基础完成' : '无需基础' }}</el-descriptions-item>
            <el-descriptions-item label="支臂1长度">{{ stepDetailData.bracketLength1 ? stepDetailData.bracketLength1 + 'm' : '—' }}</el-descriptions-item>
            <el-descriptions-item label="支臂2长度">{{ stepDetailData.bracketLength2 ? stepDetailData.bracketLength2 + 'm' : '—' }}</el-descriptions-item>
            <el-descriptions-item label="支臂3长度">{{ stepDetailData.bracketLength3 ? stepDetailData.bracketLength3 + 'm' : '—' }}</el-descriptions-item>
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
          <div class="photo-gallery">
            <div v-for="(p, i) in stepDetailData.photos" :key="i" class="gallery-img-wrap" @click="openViewer(stepDetailData.photos, p)">
              <el-image :src="p" class="gallery-img" fit="cover" />
            </div>
          </div>
        </div>
      </template>
      <el-empty v-else description="该步骤尚未完成" :image-size="60" />
    </el-dialog>
  </div>

  <!-- Image Viewer -->
  <el-image-viewer v-if="viewerVisible" :url-list="viewerUrls" :initial-index="viewerInitial" @close="viewerVisible = false" />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ticketApi, userApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage, ElMessageBox, ElImageViewer } from 'element-plus';
import { Edit } from '@element-plus/icons-vue';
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
const editSolutionVisible = ref(false);
const editSolutionText = ref('');
const stepDetailVisible = ref(false);
const stepDetailStep = ref(1);
const stepDetailTitle = ref('');
const stepDetailData = ref<any>(null);

const statusMap: Record<string, any> = { PENDING: { text: '待处理', type: 'warning' }, ASSIGNED: { text: '已指派', type: '' }, IN_PROGRESS: { text: '处理中', type: 'success' }, PENDING_REVIEW: { text: '待审核', type: 'danger' }, COMPLETED: { text: '已完成', type: 'info' }, CLOSED: { text: '已关闭', type: 'info' }, REOPENED: { text: '已重开', type: 'danger' } };
const priorityMap: Record<string, any> = { LOW: { text: '低', type: 'info' }, NORMAL: { text: '普通', type: '' }, HIGH: { text: '高', type: 'warning' }, URGENT: { text: '紧急', type: 'danger' } };
const typeMap: Record<string, string> = { FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修', INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他' };
const actionMap: Record<string, string> = { create: '创建', assign: '指派', start: '开始', complete: '完成', close: '关闭', reopen: '重开', transfer: '转单', comment: '评论', step_complete: '步骤完成' };

const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const priorityText = (p: string) => priorityMap[p]?.text || p;
const priorityType = (p: string) => priorityMap[p]?.type || '';
const typeText = (t: string) => typeMap[t] || t;
const actionText = (a: string) => actionMap[a] || a;

function parsedPhotos(raw: any): string[] {
  if (!raw) return [];
  let arr: string[] = [];
  if (typeof raw === 'string') { try { arr = JSON.parse(raw); } catch { return []; } }
  else if (Array.isArray(raw)) arr = raw;
  return arr.map(u => u.startsWith('http') ? u : u.startsWith('/') ? u : '/' + u);
}

import { computed } from 'vue';
const attachmentUrls = computed(() => (ticket.value.attachments || []).map((a: any) => a.filePath));
const step1PhotoUrls = computed(() => parsedPhotos(ticket.value.step1Photos));
const step2PhotoUrls = computed(() => parsedPhotos(ticket.value.step2Photos));
const step3PhotoUrls = computed(() => parsedPhotos(ticket.value.step3Photos));
const step4PhotoUrls = computed(() => parsedPhotos(ticket.value.step4Photos));

// Manual image viewer (stable, no flickering)
const viewerVisible = ref(false);
const viewerUrls = ref<string[]>([]);
const viewerInitial = ref(0);
function openViewer(urls: string[], current: string) {
  viewerUrls.value = urls;
  viewerInitial.value = urls.indexOf(current);
  viewerVisible.value = true;
}

async function loadDetail() {
  loading.value = true;
  try { ticket.value = (await ticketApi.detail(route.params.id as string)).data; }
  finally { loading.value = false; loadLogs(); }
}

async function loadLogs() {
  try { const r = await fetch('/api/logs?ticketId=' + route.params.id, { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } }); const d = await r.json(); logs.value = d.data?.list || d.data || []; } catch { logs.value = []; }
}

async function submitComment() {
  if (!commentText.value?.trim()) return;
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
    case 1: stepDetailData.value = t.step1Status ? { status: t.step1Status, remark: t.step1Remark, bracketLength1: t.step1BracketLength1, bracketLength2: t.step1BracketLength2, bracketLength3: t.step1BracketLength3, flangeType: t.step1FlangeType, boxDirection: t.step1BoxDirection, photos: photos(t.step1Photos), at: t.step1At } : null; break;
    case 2: stepDetailData.value = t.step2Status ? { cableMeters: t.step2CableMeters, powerType: t.step2PowerType, meterNo: t.step2MeterNo, contactName: t.step2ContactName, contactPhone: t.step2ContactPhone, remark: t.step2Remark, photos: photos(t.step2Photos), at: t.step2At } : null; break;
    case 3: stepDetailData.value = t.step3Status ? { poleTypeLabel: t.step3Status === 'skipped' ? '无需立杆' : (t.step3Status === 'baogan' ? '抱杆' : (t.step3Status === 'bigua' ? '壁挂' : '立杆完成')), poleCircumference: t.step3PoleCircumference, armLength: t.step3ArmLength, remark: t.step3Remark, photos: photos(t.step3Photos), at: t.step3At } : null; break;
    case 4: stepDetailData.value = t.step4Status ? { ipAddress: t.step4IpAddress, photos: photos(t.step4Photos), at: t.step4At } : null; break;
  }
}

async function requestHelp() {
  const { value } = await ElMessageBox.prompt('说明需要什么帮助', '请求协助', { inputPlaceholder: '例：需要梯子、链路问题需要配合', type: 'warning' }).catch(() => ({ value: undefined }));
  if (value !== undefined) {
    await ticketApi.requestHelp(ticket.value.id, value);
    ElMessage.success('已请求协助');
    loadDetail();
  }
}
async function cancelHelp() {
  await ticketApi.cancelHelp(ticket.value.id);
  ElMessage.success('已取消协助');
  loadDetail();
}

function showEditSolution() {
  editSolutionText.value = ticket.value.solution || '';
  editSolutionVisible.value = true;
}
async function confirmEditSolution() {
  await ticketApi.update(ticket.value.id, { solution: editSolutionText.value });
  ElMessage.success('处理方案已保存');
  editSolutionVisible.value = false;
  loadDetail();
}

onMounted(loadDetail);
</script>

<style scoped>
.ticket-detail-page { padding: 0 0 24px; }

/* 渐变状态头部 */
.detail-header {
  border-radius: 16px; padding: 32px; margin-bottom: 16px; color: #fff;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  box-shadow: 0 8px 32px rgba(24, 144, 255, 0.2);
}
.header-pending { background: linear-gradient(135deg, #fa8c16, #ffc53d); box-shadow: 0 8px 32px rgba(250, 140, 22, 0.2); }
.header-assigned { background: linear-gradient(135deg, #1890ff, #40a9ff); }
.header-in-progress { background: linear-gradient(135deg, #13c2c2, #36cfc9); box-shadow: 0 8px 32px rgba(19, 194, 194, 0.2); }
.header-pending-review { background: linear-gradient(135deg, #722ed1, #b37feb); box-shadow: 0 8px 32px rgba(114, 46, 209, 0.2); }
.header-closed, .header-completed { background: linear-gradient(135deg, #52c41a, #95de64); box-shadow: 0 8px 32px rgba(82, 196, 26, 0.2); }
.header-reopened { background: linear-gradient(135deg, #ff4d4f, #ff7875); box-shadow: 0 8px 32px rgba(255, 77, 79, 0.2); }

.header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.header-no { font-size: 13px; opacity: 0.8; font-family: monospace; }
.header-tags { display: flex; gap: 8px; }
.header-tag { font-size: 12px; padding: 4px 12px; background: rgba(255,255,255,0.25); border-radius: 6px; font-weight: 500; }
.header-tag-priority { background: rgba(255,255,255,0.15); }
.header-title { font-size: 24px; font-weight: 700; margin: 0 0 12px; line-height: 1.4; }
.header-meta { font-size: 13px; opacity: 0.8; display: flex; align-items: center; gap: 6px; }
.header-dot { opacity: 0.5; }

/* 操作按钮栏 */
.action-strip {
  display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap;
  background: #fff; border-radius: 12px; padding: 12px 16px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.04);
}
.back-btn { margin-left: auto; }

/* 信息卡片 */
.info-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
.info-card {
  background: #fff; border-radius: 14px; padding: 20px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.04);
}
.info-item { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; }
.info-item + .info-item { border-top: 1px solid #f5f5f5; }
.info-icon { font-size: 20px; flex-shrink: 0; margin-top: 2px; }
.info-content { flex: 1; min-width: 0; }
.info-label { display: block; font-size: 12px; color: #8c8c8c; margin-bottom: 2px; }
.info-value { display: block; font-size: 14px; color: #1a1a2e; font-weight: 500; word-break: break-all; }

/* 分区卡片 */
.section-card { margin-bottom: 16px; }
.section-header { font-weight: 600; font-size: 15px; color: #1a1a2e; }

/* 描述 */
.desc-text { white-space: pre-wrap; color: #595959; line-height: 1.8; margin: 0; font-size: 14px; }

/* 照片画廊 */
.photo-gallery { display: flex; gap: 10px; flex-wrap: wrap; }
.gallery-img-wrap { width: 120px; height: 120px; border-radius: 10px; overflow: hidden; cursor: pointer; transition: transform 0.2s; }
.gallery-img-wrap:hover { transform: scale(1.05); }
.gallery-img { width: 100%; height: 100%; }

/* 自定义时间线 */
.timeline-custom { padding-left: 4px; }
.timeline-item { display: flex; gap: 14px; padding-bottom: 20px; position: relative; }
.timeline-item:not(:last-child)::after {
  content: ''; position: absolute; left: 17px; top: 40px; bottom: 0;
  width: 2px; background: #f0f0f0;
}
.timeline-dot {
  width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  color: #fff; display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 600; z-index: 1;
}
.timeline-content { flex: 1; min-width: 0; }
.timeline-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.timeline-user { font-weight: 600; font-size: 14px; color: #1a1a2e; }
.timeline-time { font-size: 12px; color: #bfbfbf; }
.timeline-text { margin: 0; color: #595959; font-size: 14px; line-height: 1.6; }

/* 评论框 */
.comment-box { display: flex; flex-direction: column; }

/* 操作日志 */
.log-list { display: flex; flex-direction: column; gap: 8px; }
.log-item { display: flex; align-items: center; gap: 10px; font-size: 13px; padding: 8px 12px; background: #fafafa; border-radius: 8px; }
.log-time { color: #bfbfbf; font-family: monospace; font-size: 12px; flex-shrink: 0; }
.log-user { font-weight: 500; color: #1a1a2e; flex-shrink: 0; }
.log-action { flex-shrink: 0; }
.log-remark { color: #8c8c8c; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* 步骤详情 */
.step-details { display: flex; flex-direction: column; gap: 16px; }
.step-block { background: #fafafa; border-radius: 10px; padding: 16px; }
.step-block-title { font-size: 13px; font-weight: 600; color: #1890ff; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #f0f0f0; }
.step-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
.step-item { display: flex; flex-direction: column; gap: 2px; }
.step-label { font-size: 12px; color: #8c8c8c; }
.step-value { font-size: 14px; font-weight: 600; color: #1a1a2e; }
</style>
