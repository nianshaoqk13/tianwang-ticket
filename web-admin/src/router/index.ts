import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { hidden: true } },
  {
    path: '/', component: () => import('@/layouts/MainLayout.vue'), redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('@/views/dashboard/Index.vue'), meta: { title: '数据看板', icon: 'DataLine' } },
      { path: 'tickets', name: 'Tickets', redirect: '/tickets/list', meta: { title: '工单管理', icon: 'Document' },
        children: [
          { path: 'list', name: 'TicketList', component: () => import('@/views/tickets/List.vue'), meta: { title: '工单列表' } },
          { path: 'create', name: 'TicketCreate', component: () => import('@/views/tickets/Create.vue'), meta: { title: '创建工单' } },
          { path: ':id', name: 'TicketDetail', component: () => import('@/views/tickets/Detail.vue'), meta: { title: '工单详情', hidden: true } },
        ],
      },
      { path: 'devices', name: 'Devices', redirect: '/devices/list', meta: { title: '设备管理', icon: 'VideoCamera' },
        children: [
          { path: 'list', name: 'DeviceList', component: () => import('@/views/devices/List.vue'), meta: { title: '设备列表' } },
          { path: 'categories', name: 'DeviceCategories', component: () => import('@/views/devices/Categories.vue'), meta: { title: '设备分类' } },
        ],
      },
      { path: 'map', name: 'Map', component: () => import('@/views/map/Index.vue'), meta: { title: '设备地图', icon: 'MapLocation' } },
      {
        path: 'users', name: 'Users', redirect: '/users/list', meta: { title: '员工管理', icon: 'User', roles: ['ADMIN', 'MANAGER'] },
        children: [
          { path: 'list', name: 'UserList', component: () => import('@/views/users/List.vue'), meta: { title: '员工列表', roles: ['ADMIN', 'MANAGER'] } },
          { path: 'roles', name: 'RoleList', component: () => import('@/views/users/Roles.vue'), meta: { title: '权限组管理', roles: ['ADMIN'] } },
          { path: 'teams', name: 'Teams', component: () => import('@/views/users/Teams.vue'), meta: { title: '员工分组', roles: ['ADMIN', 'MANAGER'] } },
        ],
      },
      {
        path: 'inventory', name: 'Inventory', redirect: '/inventory/items', meta: { title: '库存管理', icon: 'Box', roles: ['ADMIN', 'MANAGER'] },
        children: [
          { path: 'items', name: 'InventoryItems', component: () => import('@/views/inventory/Items.vue'), meta: { title: '物料管理', roles: ['ADMIN', 'MANAGER'] } },
          { path: 'transfers', name: 'InventoryTransfers', component: () => import('@/views/inventory/Transfers.vue'), meta: { title: '调拨管理', roles: ['ADMIN', 'MANAGER'] } },
          { path: 'transactions', name: 'InventoryTx', component: () => import('@/views/inventory/Transactions.vue'), meta: { title: '出入库记录' } },
          { path: 'stocktaking', name: 'Stocktaking', component: () => import('@/views/inventory/Stocktaking.vue'), meta: { title: '库存盘点', roles: ['ADMIN', 'MANAGER'] } },
          { path: 'requisitions', name: 'Requisitions', component: () => import('@/views/inventory/Requisitions.vue'), meta: { title: '领用审批', roles: ['ADMIN', 'MANAGER'] } },
        ],
      },
      {
        path: 'expenses', name: 'Expenses', redirect: '/expenses/list', meta: { title: '报销管理', icon: 'Wallet', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
        children: [
          { path: 'list', name: 'ExpenseList', component: () => import('@/views/expenses/List.vue'), meta: { title: '报销列表', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] } },
          { path: 'create', name: 'ExpenseCreate', component: () => import('@/views/expenses/Create.vue'), meta: { title: '新建报销', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] } },
          { path: ':id', name: 'ExpenseDetail', component: () => import('@/views/expenses/Detail.vue'), meta: { title: '报销详情', hidden: true, roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] } },
        ],
      },
      { path: 'logs', name: 'Logs',  component: () => import('@/views/logs/Index.vue'), meta: { title: 'Logs', icon: 'DocumentCopy', roles: ['ADMIN', 'MANAGER'] } },
      { path: 'solutions', name: 'Solutions', component: () => import('@/views/solutions/Index.vue'), meta: { title: '处理方案' } },
      { path: 'reports', name: 'Reports', redirect: '/reports/tickets', meta: { title: '报表中心', icon: 'TrendCharts', roles: ['ADMIN', 'MANAGER'] },
        children: [
          { path: 'tickets', name: 'ReportTickets', component: () => import('@/views/reports/Tickets.vue'), meta: { title: '工单报表', roles: ['ADMIN', 'MANAGER'] } },
          { path: 'employees', name: 'ReportEmployees', component: () => import('@/views/reports/Employees.vue'), meta: { title: '员工报表', roles: ['ADMIN', 'MANAGER'] } },
        ],
      },
    ],
  },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to, _from, next) => {
  const token = localStorage.getItem('token');
  if (to.path === '/login') { token ? next('/dashboard') : next(); return; }
  if (!token) { next('/login'); return; }
  if (to.meta.roles) {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!(to.meta.roles as string[]).includes(user.role)) { next('/dashboard'); return; }
  }
  next();
});

export default router;
