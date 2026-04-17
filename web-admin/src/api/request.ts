import axios from 'axios';
import { ElMessage } from 'element-plus';

const request = axios.create({ baseURL: '/api', timeout: 15000 });

request.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

request.interceptors.response.use(
  response => {
    const { data } = response;
    if (data.code !== 0) {
      ElMessage.error(data.message || '请求失败');
      return Promise.reject(data);
    }
    return data;
  },
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    ElMessage.error(error.response?.data?.message || '网络错误');
    return Promise.reject(error);
  }
);

export default request;

export function apiGet<T = any>(url: string, params?: any) {
  return request.get<any, { code: number; data: T; message?: string }>(url, { params });
}
export function apiPost<T = any>(url: string, data?: any) {
  return request.post<any, { code: number; data: T; message?: string }>(url, data);
}
export function apiPut<T = any>(url: string, data?: any) {
  return request.put<any, { code: number; data: T; message?: string }>(url, data);
}
export function apiDelete<T = any>(url: string) {
  return request.delete<any, { code: number; data: T; message?: string }>(url);
}
