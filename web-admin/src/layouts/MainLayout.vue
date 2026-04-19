<template>
  <el-container style="height: 100vh">
    <el-aside :width="collapsed ? '64px' : '220px'" class="sidebar">
      <div class="logo">
        <el-icon size="24"><VideoCamera /></el-icon>
        <span v-show="!collapsed" class="logo-text">天网工单系统</span>
      </div>
      <el-menu :default-active="activeMenu" router background-color="#1d1e2c" text-color="#a0a3bd" active-text-color="#409eff" :collapse="collapsed">
        <template v-for="item in menuItems" :key="item.path">
          <!-- 单页菜单 -->
          <el-menu-item v-if="!item.children" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.title }}</template>
          </el-menu-item>
          <!-- 子菜单 -->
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
import {
  DataLine, Document, VideoCamera, MapLocation, TrendCharts, User,
  Box, DocumentCopy, Setting,
} from '@element-plus/icons-vue';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const collapsed = ref(false);

const activeMenu = computed(() => route.path);

// Permission check helper
function hasPermission(roles?: string[]) {
  if (!roles || roles.length === 0) return true;
  return roles.includes(userStore.userInfo?.role);
}

// Menu configuration - add new menus here!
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
    path: '/reports', title: '报表中心', icon: 'TrendCharts', roles: ['ADMIN', 'MANAGER'],
    children: [
      { path: '/reports/tickets', title: '工单报表' },
      { path: '/reports/employees', title: '员工报表' },
    ],
  },
  {
    path: '/users', title: '员工管理', icon: 'User', roles: ['ADMIN', 'MANAGER'],
    children: [
      { path: '/users/list', title: '员工列表' },
      { path: '/users/roles', title: '权限组管理', roles: ['ADMIN'] },
    ],
  },
  { path: '/logs', title: '操作日志', icon: 'DocumentCopy', roles: ['ADMIN', 'MANAGER'] },
];

const iconMap: Record<string, any> = {
  DataLine, Document, VideoCamera, MapLocation, TrendCharts, User,
  Box, DocumentCopy, Setting,
};

// Filter menu items by permission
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
.sidebar { background: linear-gradient(180deg, #1a1a2e 0%, #0f0f1e 100%); transition: width 0.3s; overflow: hidden; border-right: 1px solid rgba(255,255,255,0.05); }
.logo { height: 64px; display: flex; align-items: center; justify-content: center; gap: 10px; color: #fff; font-size: 16px; font-weight: 700; background: rgba(255,255,255,0.03); border-bottom: 1px solid rgba(255,255,255,0.06); letter-spacing: 1px; }
.logo-text { white-space: nowrap; }
.header { background: #fff; display: flex; align-items: center; gap: 16px; box-shadow: 0 1px 8px rgba(0,0,0,0.04); padding: 0 24px; border-bottom: 1px solid #f0f0f0; }
.collapse-btn { cursor: pointer; }
.collapse-btn:hover { color: #409eff; }
.breadcrumb { flex: 1; }
.header-right { display: flex; align-items: center; gap: 16px; }
.user-info { display: flex; align-items: center; gap: 8px; cursor: pointer; }
.username { font-size: 14px; }
.main-content { padding: 20px; background: #f5f7fa; }
.el-menu { border-right: none; }
</style>
