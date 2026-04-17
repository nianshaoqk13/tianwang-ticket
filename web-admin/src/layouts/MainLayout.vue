<template>
  <el-container style="height: 100vh">
    <el-aside :width="collapsed ? '64px' : '220px'" class="sidebar">
      <div class="logo">
        <el-icon size="24"><VideoCamera /></el-icon>
        <span v-show="!collapsed" class="logo-text">天网工单系统</span>
      </div>
      <el-menu :default-active="activeMenu" router background-color="#1d1e2c" text-color="#a0a3bd" active-text-color="#409eff" :collapse="collapsed">
        <el-menu-item index="/dashboard">
          <el-icon><DataLine /></el-icon>
          <template #title>数据看板</template>
        </el-menu-item>

        <el-sub-menu index="tickets">
          <template #title><el-icon><Document /></el-icon><span>工单管理</span></template>
          <el-menu-item index="/tickets/list">工单列表</el-menu-item>
          <el-menu-item index="/tickets/create">创建工单</el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="devices">
          <template #title><el-icon><VideoCamera /></el-icon><span>设备管理</span></template>
          <el-menu-item index="/devices/list">设备列表</el-menu-item>
          <el-menu-item index="/devices/categories">设备分类</el-menu-item>
        </el-sub-menu>

        <el-menu-item index="/map">
          <el-icon><MapLocation /></el-icon>
          <template #title>设备地图</template>
        </el-menu-item>

        <el-sub-menu v-if="userStore.isManager" index="reports">
          <template #title><el-icon><TrendCharts /></el-icon><span>报表中心</span></template>
          <el-menu-item index="/reports/tickets">工单报表</el-menu-item>
          <el-menu-item index="/reports/employees">员工报表</el-menu-item>
        </el-sub-menu>

        <el-sub-menu v-if="userStore.isManager" index="users">
          <template #title><el-icon><User /></el-icon><span>员工管理</span></template>
          <el-menu-item index="/users/list">员工列表</el-menu-item>
          <el-menu-item v-if="userStore.isAdmin" index="/users/roles">权限组管理</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <el-icon class="collapse-btn" @click="collapsed = !collapsed" size="20">
          <Fold v-if="!collapsed" /><Expand v-else />
        </el-icon>

        <!-- 面包屑 -->
        <el-breadcrumb separator="/" class="breadcrumb">
          <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
            {{ item.meta?.title || item.name }}
          </el-breadcrumb-item>
        </el-breadcrumb>

        <div class="header-right">
          <el-dropdown>
            <div class="user-info">
              <el-avatar :size="32">{{ userStore.userInfo?.realName?.charAt(0) }}</el-avatar>
              <span class="username">{{ userStore.userInfo?.realName }}</span>
              <el-tag size="small" :type="roleType" style="margin-left: 4px">{{ roleLabel }}</el-tag>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { ElMessageBox } from 'element-plus';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const collapsed = ref(false);

const activeMenu = computed(() => route.path);

const roleType = computed(() => {
  return { ADMIN: 'danger', MANAGER: 'warning', TECHNICIAN: 'success', VIEWER: 'info' }[userStore.userInfo?.role || ''] || '';
});

const roleLabel = computed(() => {
  return { ADMIN: '管理员', MANAGER: '主管', TECHNICIAN: '技术员', VIEWER: '查看者' }[userStore.userInfo?.role || ''] || '';
});

// 面包屑
const breadcrumbs = computed(() => {
  const matched = route.matched.filter(item => item.meta?.title && !item.meta?.hidden);
  return matched;
});

function handleLogout() {
  ElMessageBox.confirm('确认退出？', '提示', { type: 'warning' }).then(() => {
    userStore.logout();
    router.push('/login');
  });
}
</script>

<style scoped>
.sidebar {
  background: #1d1e2c;
  transition: width 0.3s;
  overflow: hidden;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  background: rgba(0, 0, 0, 0.2);
}

.logo-text { white-space: nowrap; }

.header {
  background: #fff;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  padding: 0 20px;
}

.collapse-btn { cursor: pointer; }
.collapse-btn:hover { color: #409eff; }

.breadcrumb { flex: 1; }

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.username { font-size: 14px; }

.main-content {
  padding: 16px;
  background: #f5f7fa;
}

.el-menu { border-right: none; }
</style>
