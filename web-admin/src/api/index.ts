import { apiGet, apiPost, apiPut, apiDelete } from './request';

export const authApi = {
  login: (data: { username: string; password: string }) => apiPost('/auth/login', data),
  getProfile: () => apiGet('/auth/profile'),
};

export const ticketApi = {
  smartDispatch: (assigneeIds: string[]) => apiPost('/tickets/smart-dispatch', { assigneeIds }),
  csvTemplate: () => apiGet('/tickets/csv-template'),
  importCsv: (d: any) => apiPost('/tickets/import', d),
  imageImport: (formData: FormData) => fetch('/api/tickets/image-import', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: formData }).then(r => r.json()),
  ocrBatchCreate: (devices: any[]) => fetch('/api/tickets/ocr-batch-create', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token'), 'Content-Type': 'application/json' }, body: JSON.stringify({ devices }) }).then(r => r.json()),
  list: (params?: any) => apiGet('/tickets', params),
  detail: (id: string) => apiGet(`/tickets/${id}`),
  create: (data: any) => apiPost('/tickets', data),
  update: (id: string, data: any) => apiPut(`/tickets/${id}`, data),
  assign: (id: string, assigneeId: string) => apiPost(`/tickets/${id}/assign`, { assigneeId }),
  start: (id: string) => apiPost(`/tickets/${id}/start`),
  complete: (id: string, data: any) => apiPost(`/tickets/${id}/complete`, data),
  close: (id: string, solution?: string) => apiPost(`/tickets/${id}/close`, { remark: solution }),
  reopen: (id: string, reason: string) => apiPost(`/tickets/${id}/reopen`, { reason }),
  addComment: (id: string, data: any) => apiPost(`/tickets/${id}/comments`, data),
  getLogs: (id: string) => apiGet(`/tickets/${id}/logs`),
  batchClaim: (ids: string[]) => apiPost('/tickets/batch-claim', { ids }),
  suggest: (description: string) => apiPost('/tickets/suggest', { description }),
  getYesterdayTickets: (deviceId: string) => apiGet('/tickets/yesterday-tickets', { deviceId }),
  transfer: (id: string, assigneeId: string, reason?: string) => apiPost(`/tickets/${id}/transfer`, { assigneeId, reason }),
  delete: (id: string) => apiDelete(`/tickets/${id}`),
  adaptiveImport: (formData: FormData) => fetch('/api/tickets/adaptive-import', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: formData }).then(r => r.json()),
};

export const deviceApi = {
  list: (params?: any) => apiGet('/devices', params),
  importCsv: (formData: FormData) => apiPost('/devices/import', formData),
  importNewBuild: (formData: FormData) => apiPost('/devices/import-new-build', formData),
  detail: (id: string) => apiGet(`/devices/${id}`),
  create: (data: any) => apiPost('/devices', data),
  update: (id: string, data: any) => apiPut(`/devices/${id}`, data),
  delete: (id: string) => apiDelete(`/devices/${id}`),
  stats: () => apiGet('/devices/stats'),
  mapDevices: (keyword?: string, status?: string, categoryId?: string) => apiGet('/devices/map', { keyword, status, categoryId }),
  search: (keyword: string) => apiGet('/devices/search', { keyword }),
  getCsvTemplate: () => apiGet('/devices/csv-template'),
  getCsvTemplateNewBuild: () => apiGet('/devices/csv-template-new-build'),
};

// ========== 设备分类 ==========
export const categoryApi = {
  tree: () => apiGet('/device-categories/tree'),
  list: () => apiGet('/device-categories'),
  regions: () => apiGet('/device-categories/regions'),
  projects: (regionId: string) => apiGet(`/device-categories/projects/${regionId}`),
  detail: (id: string) => apiGet(`/device-categories/${id}`),
  create: (data: any) => apiPost('/device-categories', data),
  update: (id: string, data: any) => apiPut(`/device-categories/${id}`, data),
  delete: (id: string) => apiDelete(`/device-categories/${id}`),
};

export const userApi = {
  list: (params?: any) => apiGet('/users', params),
  detail: (id: string) => apiGet(`/users/${id}`),
  create: (data: any) => apiPost('/users', data),
  update: (id: string, data: any) => apiPut(`/users/${id}`, data),
  delete: (id: string) => apiDelete(`/users/${id}`),
  technicians: () => apiGet('/users/technicians'),
  getTeams: () => apiGet('/users/teams'),
  createTeam: (data: any) => apiPost('/users/teams', data),
  updateTeam: (id: string, data: any) => apiPut('/users/teams/' + id, data),
  deleteTeam: (id: string) => apiDelete('/users/teams/' + id),
  setTeamMembers: (id: string, userIds: string[]) => apiPut('/users/teams/' + id + '/members', { userIds }),
  removeTeamMember: (userId: string) => apiDelete('/users/teams/members/' + userId),
};

export const dashboardApi = {
  stats: () => apiGet('/dashboard/stats'),
  recentTickets: (limit?: number) => apiGet('/dashboard/recent', { limit }),
  trend: (days?: number) => apiGet('/dashboard/trend', { days }),
  types: () => apiGet('/dashboard/types'),
  technicianStats: () => apiGet('/dashboard/technicians'),
  regions: () => apiGet('/dashboard/regions'),
  priorities: () => apiGet('/dashboard/priorities'),
  aging: () => apiGet('/dashboard/aging'),
  technicianRanking: () => apiGet('/dashboard/technician-ranking'),
  projectStats: () => apiGet('/dashboard/project-stats'),
  today: () => apiGet('/dashboard/today'),
  todaySteps: () => apiGet('/dashboard/today-steps'),
};

export const reportApi = {
  tickets: (params?: any) => apiGet('/reports/tickets', params),
  employees: (params?: any) => apiGet('/reports/employees', params),
  exportTickets: (params?: any) => { const q = new URLSearchParams(params || {}).toString(); fetch('/api/reports/tickets/export' + (q ? '?' + q : ''), { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => { if (r.status===401) { window.location.href='/login'; return; } return r.blob(); }).then(b => { if(b){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='工单报表.csv';a.click();URL.revokeObjectURL(u);}}); },
  exportEmployees: (params?: any) => { const q = new URLSearchParams(params || {}).toString(); fetch('/api/reports/employees/export' + (q ? '?' + q : ''), { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => { if (r.status===401) { window.location.href='/login'; return; } return r.blob(); }).then(b => { if(b){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='员工报表.csv';a.click();URL.revokeObjectURL(u);}}); },
};

export const logApi = {
  list: (params?: any) => apiGet('/logs', params),
};

export const inventoryApi = {
  items: (p?: any) => apiGet('/inventory/items', p),
  // 导出
  exportTransactions: (p?: any) => { const q = new URLSearchParams(p || {}).toString(); fetch('/api/inventory/transactions/export' + (q ? '?' + q : ''), { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => { if (r.status===401) { window.location.href='/login'; return; } return r.blob(); }).then(b => { if(b){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='库存流水.csv';a.click();URL.revokeObjectURL(u);}}); },
  exportRequisitions: (p?: any) => { const q = new URLSearchParams(p || {}).toString(); fetch('/api/inventory/requisitions/export' + (q ? '?' + q : ''), { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => { if (r.status===401) { window.location.href='/login'; return; } return r.blob(); }).then(b => { if(b){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='领用记录.csv';a.click();URL.revokeObjectURL(u);}}); },
  exportTransfers: (p?: any) => { const q = new URLSearchParams(p || {}).toString(); fetch('/api/inventory/transfers/export' + (q ? '?' + q : ''), { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => { if (r.status===401) { window.location.href='/login'; return; } return r.blob(); }).then(b => { if(b){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='调拨记录.csv';a.click();URL.revokeObjectURL(u);}}); },
  getItem: (id: string) => apiGet(`/inventory/items/${id}`),
  createItem: (d: any) => apiPost('/inventory/items', d),
  updateItem: (id: string, d: any) => apiPut(`/inventory/items/${id}`, d),
  deleteItem: (id: string) => apiDelete(`/inventory/items/${id}`),
  inbound: (d: any) => apiPost('/inventory/inbound', d),
  outbound: (d: any) => apiPost('/inventory/outbound', d),
  returnItem: (d: any) => apiPost('/inventory/return', d),
  useItem: (d: any) => apiPost('/inventory/use', d),
  adjust: (d: any) => apiPost('/inventory/adjust', d),
  // 调拨
  createTransfer: (d: any) => apiPost('/inventory/transfer', d),
  approveTransfer: (id: string, d: any) => apiPost(`/inventory/transfer/${id}/approve`, d),
  completeTransfer: (id: string) => apiPost(`/inventory/transfer/${id}/complete`),
  cancelTransfer: (id: string) => apiPost(`/inventory/transfer/${id}/cancel`),
  transfers: (p?: any) => apiGet('/inventory/transfers', p),
  // 查询
  transactions: (p?: any) => apiGet('/inventory/transactions', p),
  alerts: () => apiGet('/inventory/alerts'),
  stats: () => apiGet('/inventory/stats'),
  categories: () => apiGet('/inventory/categories'),
  // 领用/退还申请
  listRequisitions: (p?: any) => apiGet('/inventory/requisitions', p),
  approveRequisition: (id: string, d: any) => apiPost('/inventory/requisition/' + id + '/approve', d),
  myStock: () => apiGet('/inventory/my-stock'),
};

export const permissionsApi = {
  get: () => apiGet('/permissions'),
  update: (data: any) => apiPut('/permissions', data),
  check: () => apiGet('/permissions/check'),
  defaults: () => apiGet('/permissions/defaults'),
  meta: () => apiGet('/permissions/meta'),
  // 自定义权限组
  getGroups: () => apiGet('/permissions/groups'),
  createGroup: (data: any) => apiPost('/permissions/groups', data),
  updateGroup: (id: string, data: any) => apiPut('/permissions/groups/' + id, data),
  deleteGroup: (id: string) => apiDelete('/permissions/groups/' + id),
};

export const expenseApi = {
  list: (params?: any) => apiGet('/expenses', params),
  exportCsv: (params?: any) => { const q = new URLSearchParams(params || {}).toString(); fetch('/api/expenses/export' + (q ? '?' + q : ''), { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } }).then(r => { if (r.status===401) { window.location.href='/login'; return; } return r.blob(); }).then(b => { if(b){const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='报销记录.csv';a.click();URL.revokeObjectURL(u);}}); },
  detail: (id: string) => apiGet('/expenses/' + id),
  create: (data: any) => apiPost('/expenses', data),
  update: (id: string, data: any) => apiPut('/expenses/' + id, data),
  submit: (id: string) => apiPost('/expenses/' + id + '/submit'),
  approve: (id: string, approved: boolean, rejectReason?: string) => apiPost('/expenses/' + id + '/approve', { approved, rejectReason }),
  pay: (id: string) => apiPost('/expenses/' + id + '/pay'),
  cancel: (id: string) => apiPost('/expenses/' + id + '/cancel'),
  delete: (id: string) => apiDelete('/expenses/' + id),
  stats: () => apiGet('/expenses/stats'),
  monthlyReport: (params?: any) => apiGet('/expenses/monthly-report', params),
  categories: () => apiGet('/expenses/categories'),
};


export const solutionApi = {
  list: () => apiGet('/solutions'),
  listAll: () => apiGet('/solutions/all'),
  create: (data: any) => apiPost('/solutions', data),
  update: (id: string, data: any) => apiPut('/solutions/' + id, data),
  delete: (id: string) => apiDelete('/solutions/' + id),
};
