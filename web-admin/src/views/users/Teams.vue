<template>
  <div class="teams-page">
    <div class="teams-header">
      <h2>👥 员工分组管理</h2>
      <p class="subtitle">同组员工可以互相查看和操作工单</p>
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
            <div class="group-desc" v-if="group.description">{{ group.description }}</div>
          </div>
        </div>
      </div>

      <!-- 右侧：成员管理 -->
      <div class="teams-main">
        <template v-if="selectedGroup">
          <div class="main-header">
            <div>
              <h3>{{ selectedGroup.name }}</h3>
              <p v-if="selectedGroup.description">{{ selectedGroup.description }}</p>
            </div>
            <div class="header-actions">
              <el-button
                v-if="selectedGroup.id !== '__ungrouped__'"
                type="danger"
                size="small"
                plain
                @click="deleteGroup(selectedGroup)"
              >删除分组</el-button>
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
                <div class="member-avatar">
                  {{ (member.realName || member.username || '?').charAt(0) }}
                </div>
                <div class="member-info">
                  <span class="member-name">{{ member.realName || member.username }}</span>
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

    <!-- 新建分组弹窗 -->
    <el-dialog v-model="createVisible" title="新建分组" width="400px">
      <el-form :model="createForm" label-width="80px">
        <el-form-item label="分组名称" required>
          <el-input v-model="createForm.name" placeholder="如：城北片区组" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="createGroup" :loading="creating">创建</el-button>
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
const totalUsers = ref(0)

// Create dialog
const createVisible = ref(false)
const creating = ref(false)
const createForm = ref({ name: '', description: '' })

// Add member dialog
const addMemberVisible = ref(false)
const adding = ref(false)
const selectedUserIds = ref([])
const allUsers = ref([])

const availableUsers = computed(() => {
  return allUsers.value.map(u => ({
    id: u.id,
    displayName: `${u.realName || u.username}${u.phone ? ' (' + u.phone + ')' : ''}`,
  }))
})

async function loadTeams() {
  try {
    const res = await userApi.getTeams()
    teams.value = res.data.teams
    totalUsers.value = res.data.totalUsers
    // Keep selected group if still exists
    if (selectedGroup.value) {
      const found = teams.value.find(g => g.id === selectedGroup.value.id)
      if (found) selectedGroup.value = found
    }
  } catch (e) {
    ElMessage.error('加载分组失败')
  }
}

function selectGroup(group) {
  selectedGroup.value = group
}

function showCreateDialog() {
  createForm.value = { name: '', description: '' }
  createVisible.value = true
}

async function createGroup() {
  if (!createForm.value.name.trim()) {
    ElMessage.warning('请输入分组名称')
    return
  }
  creating.value = true
  try {
    await userApi.createTeam({
      name: createForm.value.name.trim(),
      description: createForm.value.description.trim(),
      permissions: { dashboard: true, tickets: true },
    })
    ElMessage.success('分组创建成功')
    createVisible.value = false
    await loadTeams()
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '创建失败')
  } finally {
    creating.value = false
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
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.response?.data?.message || '删除失败')
  }
}

async function showAddMember() {
  // Load all users for transfer
  try {
    const res = await userApi.list({ pageSize: 999 })
    allUsers.value = res.data.list.filter(u => u.isActive && u.role === 'TECHNICIAN')
  } catch (e) {
    ElMessage.error('加载用户列表失败')
    return
  }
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
    const assignments = selectedUserIds.value.map(userId => ({
      userId,
      groupId: selectedGroup.value.id,
    }))
    await userApi.updateTeams({ assignments })
    ElMessage.success(`已添加 ${selectedUserIds.value.length} 名成员`)
    addMemberVisible.value = false
    await loadTeams()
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
    await userApi.updateTeams({ assignments: [{ userId: member.id, groupId: null }] })
    ElMessage.success('已移出')
    await loadTeams()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.response?.data?.message || '操作失败')
  }
}

onMounted(() => {
  loadTeams()
})
</script>

<style scoped>
.teams-page {
  padding: 24px;
  background: #f5f7fa;
  min-height: 100%;
}
.teams-header {
  margin-bottom: 20px;
}
.teams-header h2 {
  margin: 0 0 4px 0;
  font-size: 20px;
  color: #303133;
}
.teams-header .subtitle {
  margin: 0;
  color: #909399;
  font-size: 13px;
}
.teams-layout {
  display: flex;
  gap: 16px;
  height: calc(100vh - 180px);
}
.teams-sidebar {
  width: 280px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
  font-weight: 600;
  color: #303133;
}
.group-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}
.group-item {
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 4px;
}
.group-item:hover {
  background: #f0f5ff;
}
.group-item.active {
  background: #e6f4ff;
  border: 1px solid #91caff;
}
.group-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.group-name {
  font-weight: 500;
  color: #303133;
}
.group-desc {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
.teams-main {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  padding: 20px;
  overflow-y: auto;
}
.main-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}
.main-header h3 {
  margin: 0 0 4px 0;
  font-size: 18px;
}
.main-header p {
  margin: 0;
  color: #909399;
  font-size: 13px;
}
.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-weight: 600;
  color: #303133;
}
.member-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
}
.member-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 8px;
  transition: all 0.2s;
}
.member-card:hover {
  background: #f0f5ff;
}
.member-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 16px;
  flex-shrink: 0;
}
.member-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.member-name {
  font-weight: 500;
  color: #303133;
}
.member-phone {
  font-size: 12px;
  color: #909399;
}
</style>
