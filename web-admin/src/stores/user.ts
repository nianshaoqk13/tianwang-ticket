import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { authApi } from '@/api';

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '');
  const userInfo = ref<any>(JSON.parse(localStorage.getItem('user') || 'null'));

  const isLoggedIn = computed(() => !!token.value);
  const isAdmin = computed(() => userInfo.value?.role === 'ADMIN');
  const isManager = computed(() => ['ADMIN', 'MANAGER'].includes(userInfo.value?.role || ''));

  async function login(username: string, password: string) {
    const res = await authApi.login({ username, password });
    token.value = res.data.token;
    userInfo.value = res.data.user;
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify(res.data.user));
    await loadPermissions();
  }

  function logout() {
    token.value = '';
    userInfo.value = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  // Dynamic permissions
  const permissions = ref<Record<string, boolean>>({});

  async function loadPermissions() {
    try {
      const { permissionsApi } = await import('@/api');
      const res = await permissionsApi.check();
      permissions.value = res.data;
    } catch(e) {}
  }

  function can(action: string): boolean {
    if (userInfo.value?.role === 'ADMIN') return true; // Admin always has access
    return permissions.value[action] === true;
  }

  return { token, userInfo, isLoggedIn, isAdmin, isManager, permissions, can, loadPermissions, login, logout };
});
