<template>
  <el-container style="height: 100vh">
    <el-aside :width="collapsed ? '64px' : '220px'" class="sidebar">
      <div class="logo">
        <div class="logo-icon">
          <img src="/logo.svg" style="width:28px;height:28px;" />
        </div>
        <span v-show="!collapsed" class="logo-text">月馨科技</span>
      </div>
      <el-menu :default-active="activeMenu" router background-color="transparent" text-color="rgba(255,255,255,0.6)" active-text-color="#fff" :collapse="collapsed">
        <template v-for="item in menuItems" :key="item.path">
          <el-menu-item v-if="!item.children" :index="item.path" class="menu-item-custom">
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.title }}</template>
          </el-menu-item>
          <el-sub-menu v-else :index="item.path">
            <template #title><el-icon><component :is="item.icon" /></el-icon><span>{{ item.title }}</span></template>
            <el-menu-item v-for="child in item.children" :key="child.path" :index="child.path">
              {{ child.title }}
            </el-menu-item>
          </el-sub-menu>
        </template>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <el-icon class="collapse-btn" @click="collapsed = !collapsed" size="20">
          <Fold v-if="!collapsed" /><Expand v-else />
        </el-icon>
        <el-breadcrumb separator="/" class="breadcrumb">
          <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">{{ item.meta?.title || item.name }}</el-breadcrumb-item>
        </el-breadcrumb>
        <div class="header-right">
          <el-dropdown>
            <div class="user-info">
              <div class="user-avatar">{{ userStore.userInfo?.realName?.charAt(0) }}</div>
              <div class="user-meta">
                <span class="username">{{ userStore.userInfo?.realName }}</span>
                <el-tag size="small" :type="roleType" effect="plain">{{ roleLabel }}</el-tag>
              </div>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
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
import {
  DataLine, Document, VideoCamera, MapLocation, TrendCharts, User,
  Box, DocumentCopy, Setting, SwitchButton,
} from '@element-plus/icons-vue';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const collapsed = ref(false);
const activeMenu = computed(() => route.path);

function hasPermission(roles?: string[]) {
  if (!roles || roles.length === 0) return true;
  return roles.includes(userStore.userInfo?.role);
}

const allMenuItems = [
  { path: '/dashboard', title: '数据看板', icon: 'DataLine' },
  {
    path: '/tickets', title: '工单管理', icon: 'Document',
    children: [
      { path: '/tickets/list', title: '工单列表' },
      { path: '/tickets/create', title: '创建工单' },
    ],
  },
  {
    path: '/devices', title: '设备管理', icon: 'VideoCamera',
    children: [
      { path: '/devices/list', title: '设备列表' },
      { path: '/devices/categories', title: '设备分类' },
    ],
  },
  { path: '/map', title: '设备地图', icon: 'MapLocation' },
  {
    path: '/inventory', title: '库存管理', icon: 'Box', roles: ['ADMIN', 'MANAGER'],
    children: [
      { path: '/inventory/items', title: '物料管理' },
      { path: '/inventory/transfers', title: '调拨管理' },
      { path: '/inventory/requisitions', title: '领用审批' },
      { path: '/inventory/transactions', title: '出入库记录' },
    ],
  },
  {
    path: '/expenses', title: '报销管理', icon: 'Wallet', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
    children: [
      { path: '/expenses/list', title: '报销列表' },
      { path: '/expenses/create', title: '新建报销' },
    ],
  },
  {
    path: '/reports', title: '报表中心', icon: 'TrendCharts', roles: ['ADMIN', 'MANAGER'],
    children: [
      { path: '/reports/tickets', title: '工单报表' },
      { path: '/reports/employees', title: '员工报表' },
    ],
  },
  { path: '/solutions', title: '处理方案', icon: 'Document', roles: ['ADMIN', 'MANAGER'] },
  {
    path: '/users', title: '员工管理', icon: 'User', roles: ['ADMIN', 'MANAGER'],
    children: [
      { path: '/users/list', title: '员工列表' },
      { path: '/users/teams', title: '员工分组' },
      { path: '/users/roles', title: '权限组管理', roles: ['ADMIN'] },
    ],
  },
  { path: '/logs', title: '操作日志', icon: 'DocumentCopy', roles: ['ADMIN', 'MANAGER'] },
];

const iconMap: Record<string, any> = {
  DataLine, Document, VideoCamera, MapLocation, TrendCharts, User,
  Box, DocumentCopy, Setting,
};

const menuItems = computed(() => {
  return allMenuItems
    .filter(item => hasPermission(item.roles))
    .map(item => ({
      ...item,
      icon: iconMap[item.icon] || Document,
      children: item.children?.filter(child => hasPermission(child.roles)),
    }));
});

const roleType = computed(() => {
  return { ADMIN: 'danger', MANAGER: 'warning', TECHNICIAN: 'success', VIEWER: 'info' }[userStore.userInfo?.role || ''] || '';
});

const roleLabel = computed(() => {
  return { ADMIN: '管理员', MANAGER: '主管', TECHNICIAN: '技术员', VIEWER: '查看者' }[userStore.userInfo?.role || ''] || '';
});

const breadcrumbs = computed(() => route.matched.filter(item => item.meta?.title && !item.meta?.hidden));

function handleLogout() {
  ElMessageBox.confirm('确认退出？', '提示', { type: 'warning' }).then(() => {
    userStore.logout();
    router.push('/login');
  });
}
</script>

<style scoped>
.sidebar {
  background: linear-gradient(180deg, #1a1a2e 0%, #12121f 100%);
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  border-right: none;
  box-shadow: 4px 0 20px rgba(0, 0, 0, 0.15);
}

.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  letter-spacing: 1px;
}

.logo-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-text {
  white-space: nowrap;
}

.el-menu {
  border-right: none;
  padding: 8px;
}

.el-menu-item {
  border-radius: 10px !important;
  margin: 2px 0;
  height: 44px !important;
  line-height: 44px !important;
  transition: all 0.2s;
}

.el-menu-item:hover {
  background: rgba(255, 255, 255, 0.06) !important;
}

.el-menu-item.is-active {
  background: linear-gradient(135deg, rgba(24, 144, 255, 0.3), rgba(54, 207, 201, 0.2)) !important;
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.15);
}

:deep(.el-sub-menu__title) {
  border-radius: 10px !important;
  height: 44px !important;
  line-height: 44px !important;
}

:deep(.el-sub-menu__title:hover) {
  background: rgba(255, 255, 255, 0.06) !important;
}

:deep(.el-menu--inline .el-menu-item) {
  padding-left: 52px !important;
}

.header {
  background: #fff;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 8px rgba(0, 0, 0, 0.04);
  padding: 0 24px;
  border-bottom: 1px solid #f0f0f0;
  height: 56px;
}

.collapse-btn {
  cursor: pointer;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.collapse-btn:hover {
  background: #f5f7fa;
  color: #1890ff;
}

.breadcrumb {
  flex: 1;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 10px;
  transition: background 0.2s;
}

.user-info:hover {
  background: #f5f7fa;
}

.user-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
}

.user-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.username {
  font-size: 13px;
  font-weight: 500;
  color: #1a1a2e;
  line-height: 1;
}

.main-content {
  padding: 20px;
  background: #f5f7fa;
}
</style>
