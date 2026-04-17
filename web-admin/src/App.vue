<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useUserStore } from './stores/user';

onMounted(() => {
  // 页面加载时检查 token
  const store = useUserStore();
  if (!store.isLoggedIn && window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
});
</script>
