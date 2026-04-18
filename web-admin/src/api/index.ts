import { apiGet, apiPost, apiPut, apiDelete } from './request';

export const authApi = {
  login: (data: { username: string; password: string }) => apiPost('/auth/login', data),
  getProfile: () => apiGet('/auth/profile'),
};

export const ticketApi = {
  list: (params?: any) => apiGet('/tickets', params),
  detail: (id: string) => apiGet(`/tickets/${id}`),
  create: (data: any) => apiPost('/tickets', data),
  update: (id: string, data: any) => apiPut(`/tickets/${id}`, data),
  assign: (id: string, assigneeId: string) => apiPost(`/tickets/${id}/assign`, { assigneeId }),
  start: (id: string) => apiPost(`/tickets/${id}/start`),
  complete: (id: string, data: any) => apiPost(`/tickets/${id}/complete`, data),
  close: (id: string) => apiPost(`/tickets/${id}/close`),
  reopen: (id: string, reason: string) => apiPost(`/tickets/${id}/reopen`, { reason }),
  addComment: (id: string, data: any) => apiPost(`/tickets/${id}/comments`, data),
  getLogs: (id: string) => apiGet(`/tickets/${id}/logs`),
};

export const deviceApi = {
  list: (params?: any) => apiGet('/devices', params),
  importCsv: (formData: FormData) => apiPost('/devices/import', formData),
  detail: (id: string) => apiGet(`/devices/${id}`),
  create: (data: any) => apiPost('/devices', data),
  update: (id: string, data: any) => apiPut(`/devices/${id}`, data),
  delete: (id: string) => apiDelete(`/devices/${id}`),
  stats: () => apiGet('/devices/stats'),
  mapDevices: (keyword?: string) => apiGet('/devices/map', { keyword }),
  search: (keyword: string) => apiGet('/devices/search', { keyword }),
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
};

export const dashboardApi = {
  stats: () => apiGet('/dashboard/stats'),
  recentTickets: (limit?: number) => apiGet('/dashboard/recent', { limit }),
  trend: (days?: number) => apiGet('/dashboard/trend', { days }),
  types: () => apiGet('/dashboard/types'),
};

export const reportApi = {
  tickets: (params?: any) => apiGet('/reports/tickets', params),
  employees: (params?: any) => apiGet('/reports/employees', params),
};

export const logApi = {
  list: (params?: any) => apiGet('/logs', params),
};
