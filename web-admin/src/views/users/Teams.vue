<template>
  <div class="teams-page">
    <div class="teams-header">
      <h2>👥 员工分组管理</h2>
      <p class="subtitle">每组一个组长，组员可以查看和操作组长的工单</p>
    </div>

    <div class="teams-layout">
      <!-- 左侧：分组列表 -->
      <div class="teams-sidebar">
        <div class="sidebar-header">
          <span>分组列表</span>
          <el-button type="primary" size="small" @click="showCreateDialog">
            <el-icon><Plus /></el-icon> 新建分组
          </el-button>
        </div>
        <div class="group-list">
          <div
            v-for="group in teams"
            :key="group.id"
            class="group-item"
            :class="{ active: selectedGroup?.id === group.id }"
            @click="selectGroup(group)"
          >
            <div class="group-info">
              <span class="group-name">{{ group.name }}</span>
              <el-tag size="small" type="info">{{ group.members.length }}人</el-tag>
            </div>
            <div class="group-leader" v-if="group.leader">
              组长：{{ group.leader.realName || group.leader.username }}
            </div>
            <div class="group-desc" v-if="group.id === '__ungrouped__'">未分配到任何分组的技术员</div>
          </div>
        </div>
      </div>

      <!-- 右侧：成员管理 -->
      <div class="teams-main">
        <template v-if="selectedGroup">
          <div class="main-header">
            <div>
              <h3>{{ selectedGroup.name }}</h3>
              <p v-if="selectedGroup.leader" style="color: #409eff; font-size: 14px">
                组长：{{ selectedGroup.leader.realName || selectedGroup.leader.username }}
                <span v-if="selectedGroup.leader.phone" style="color: #909399; margin-left: 8px">{{ selectedGroup.leader.phone }}</span>
              </p>
            </div>
            <div class="header-actions" v-if="selectedGroup.id !== '__ungrouped__'">
              <el-button type="primary" size="small" plain @click="showEditGroup(selectedGroup)">编辑</el-button>
              <el-button type="danger" size="small" plain @click="deleteGroup(selectedGroup)">删除分组</el-button>
            </div>
          </div>

          <!-- 成员列表 -->
          <div class="members-section">
            <div class="section-title">
              <span>组内成员（{{ selectedGroup.members.length }}人）</span>
              <el-button
                v-if="selectedGroup.id !== '__ungrouped__'"
                type="primary"
                size="small"
                plain
                @click="showAddMember"
              >添加成员</el-button>
            </div>
            <div class="member-list">
              <div v-for="member in selectedGroup.members" :key="member.id" class="member-card">
                <div class="member-avatar" :class="{ 'is-leader': selectedGroup.leader?.id === member.id }">
                  {{ (member.realName || member.username || '?').charAt(0) }}
                </div>
                <div class="member-info">
                  <span class="member-name">
                    {{ member.realName || member.username }}
                    <el-tag v-if="selectedGroup.leader?.id === member.id" size="small" type="warning" effect="dark" style="margin-left: 4px">组长</el-tag>
                  </span>
                  <span class="member-phone">{{ member.phone || '' }}</span>
                </div>
                <el-button
                  v-if="selectedGroup.id !== '__ungrouped__'"
                  type="danger"
                  size="small"
                  text
                  @click="removeMember(member)"
                >移出</el-button>
              </div>
              <el-empty v-if="selectedGroup.members.length === 0" description="暂无成员" :image-size="80" />
            </div>
          </div>
        </template>
        <el-empty v-else description="请在左侧选择一个分组" />
      </div>
    </div>

    <!-- 新建/编辑分组弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑分组' : '新建分组'" width="450px">
      <el-form :model="groupForm" label-width="80px">
        <el-form-item label="分组名称" required>
          <el-input v-model="groupForm.name" placeholder="如：城北片区组" />
        </el-form-item>
        <el-form-item label="组长" required>
          <el-select v-model="groupForm.leaderId" filterable placeholder="选择组长" style="width: 100%">
            <el-option
              v-for="u in allTechnicians"
              :key="u.id"
              :label="(u.realName || u.username) + (u.phone ? ' (' + u.phone + ')' : '')"
              :value="u.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveGroup" :loading="saving">{{ isEdit ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>

    <!-- 添加成员弹窗 -->
    <el-dialog v-model="addMemberVisible" title="添加成员" width="500px">
      <el-transfer
        v-model="selectedUserIds"
        :data="availableUsers"
        :titles="['可选人员', '已选人员']"
        :props="{ key: 'id', label: 'displayName' }"
        filterable
        filter-placeholder="搜索姓名"
      />
      <template #footer>
        <el-button @click="addMemberVisible = false">取消</el-button>
        <el-button type="primary" @click="addMembers" :loading="adding">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { userApi } from '@/api/index'

const teams = ref([])
const selectedGroup = ref(null)
const allTechnicians = ref([])

// Dialog state
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const groupForm = ref({ name: '', leaderId: '' })
let editGroupId = null

// Add member dialog
const addMemberVisible = ref(false)
const adding = ref(false)
const selectedUserIds = ref([])

const availableUsers = computed(() => {
  // 只显示未分组的技术员 + 当前组的成员（排除已选的）
  const currentMemberIds = new Set(selectedGroup.value?.members?.map(m => m.id) || [])
  return allTechnicians.value
    .filter(u => !currentMemberIds.has(u.id) && (!u.teamId || u.teamId === selectedGroup.value?.id))
    .map(u => ({
      id: u.id,
      displayName: `${u.realName || u.username}${u.phone ? ' (' + u.phone + ')' : ''}`,
    }))
})

async function loadTeams() {
  try {
    const res = await userApi.getTeams()
    teams.value = res.data.teams
    // 保持选中状态
    if (selectedGroup.value) {
      const found = teams.value.find(g => g.id === selectedGroup.value.id)
      if (found) selectedGroup.value = found
    }
  } catch (e) {
    ElMessage.error('加载分组失败')
  }
}

async function loadTechnicians() {
  try {
    const res = await userApi.list({ pageSize: 999, role: 'TECHNICIAN' })
    allTechnicians.value = res.data.list.filter(u => u.isActive)
  } catch (e) {
    console.error('加载技术员失败', e)
  }
}

function selectGroup(group) {
  selectedGroup.value = group
}

function showCreateDialog() {
  isEdit.value = false
  editGroupId = null
  groupForm.value = { name: '', leaderId: '' }
  dialogVisible.value = true
}

function showEditGroup(group) {
  isEdit.value = true
  editGroupId = group.id
  groupForm.value = { name: group.name, leaderId: group.leader?.id || '' }
  dialogVisible.value = true
}

async function saveGroup() {
  if (!groupForm.value.name.trim()) {
    ElMessage.warning('请输入分组名称')
    return
  }
  if (!groupForm.value.leaderId) {
    ElMessage.warning('请选择组长')
    return
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await userApi.updateTeam(editGroupId, {
        name: groupForm.value.name.trim(),
        leaderId: groupForm.value.leaderId,
      })
      ElMessage.success('分组已更新')
    } else {
      await userApi.createTeam({
        name: groupForm.value.name.trim(),
        leaderId: groupForm.value.leaderId,
      })
      ElMessage.success('分组已创建')
    }
    dialogVisible.value = false
    await loadTeams()
    await loadTechnicians()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '操作失败')
  } finally {
    saving.value = false
  }
}

async function deleteGroup(group) {
  try {
    await ElMessageBox.confirm(
      `确定删除分组「${group.name}」？组内成员将变为未分组状态。`,
      '删除确认',
      { type: 'warning' }
    )
    await userApi.deleteTeam(group.id)
    ElMessage.success('分组已删除')
    selectedGroup.value = null
    await loadTeams()
    await loadTechnicians()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.response?.data?.message || '删除失败')
  }
}

function showAddMember() {
  selectedUserIds.value = []
  addMemberVisible.value = true
}

async function addMembers() {
  if (selectedUserIds.value.length === 0) {
    ElMessage.warning('请选择要添加的成员')
    return
  }
  adding.value = true
  try {
    await userApi.setTeamMembers(selectedGroup.value.id, selectedUserIds.value)
    ElMessage.success(`已添加 ${selectedUserIds.value.length} 名成员`)
    addMemberVisible.value = false
    await loadTeams()
    await loadTechnicians()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '添加失败')
  } finally {
    adding.value = false
  }
}

async function removeMember(member) {
  try {
    await ElMessageBox.confirm(
      `确定将「${member.realName || member.username}」移出「${selectedGroup.value.name}」？`,
      '移出确认',
      { type: 'warning' }
    )
    await userApi.removeTeamMember(member.id)
    ElMessage.success('已移出')
    await loadTeams()
    await loadTechnicians()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.response?.data?.message || '操作失败')
  }
}

onMounted(async () => {
  await Promise.all([loadTeams(), loadTechnicians()])
})
</script>

<style scoped>
.teams-page { padding: 0; }
.teams-header { margin-bottom: 16px; }
.teams-header h2 { margin: 0 0 4px 0; font-size: 20px; }
.teams-header .subtitle { color: #909399; font-size: 14px; margin: 0; }

.teams-layout { display: flex; gap: 16px; min-height: calc(100vh - 200px); }

.teams-sidebar { width: 280px; flex-shrink: 0; }
.sidebar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-weight: 600; }
.group-list { display: flex; flex-direction: column; gap: 8px; }
.group-item {
  padding: 12px 16px; border-radius: 8px; cursor: pointer;
  background: #fff; border: 1px solid #e4e7ed; transition: all 0.2s;
}
.group-item:hover { border-color: #409eff; }
.group-item.active { border-color: #409eff; background: #ecf5ff; }
.group-info { display: flex; justify-content: space-between; align-items: center; }
.group-name { font-weight: 600; font-size: 14px; }
.group-leader { color: #409eff; font-size: 12px; margin-top: 4px; }
.group-desc { color: #909399; font-size: 12px; margin-top: 4px; }

.teams-main { flex: 1; background: #fff; border-radius: 8px; border: 1px solid #e4e7ed; padding: 20px; }
.main-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #f0f0f0; }
.main-header h3 { margin: 0 0 4px 0; font-size: 18px; }
.header-actions { display: flex; gap: 8px; }

.section-title { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-weight: 600; }
.member-list { display: flex; flex-direction: column; gap: 8px; }
.member-card {
  display: flex; align-items: center; gap: 12px; padding: 10px 16px;
  border-radius: 8px; background: #fafafa; border: 1px solid #f0f0f0;
}
.member-avatar {
  width: 36px; height: 36px; border-radius: 50%; background: #e4e7ed;
  display: flex; align-items: center; justify-content: center;
  font-weight: 600; font-size: 14px; color: #606266; flex-shrink: 0;
}
.member-avatar.is-leader { background: #409eff; color: #fff; }
.member-info { flex: 1; }
.member-name { font-weight: 600; font-size: 14px; display: flex; align-items: center; }
.member-phone { color: #909399; font-size: 12px; }
</style>
