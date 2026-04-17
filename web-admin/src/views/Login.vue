<template>
  <div class="login-container">
    <el-card class="login-card">
      <div class="login-header">
        <el-icon size="48" color="#409eff"><VideoCamera /></el-icon>
        <h1>天网维护工单系统</h1>
        <p>Web 管理后台</p>
      </div>
      <el-form :model="form" @submit.prevent="handleLogin">
        <el-form-item><el-input v-model="form.username" placeholder="用户名" prefix-icon="User" size="large" /></el-form-item>
        <el-form-item><el-input v-model="form.password" placeholder="密码" type="password" prefix-icon="Lock" size="large" show-password /></el-form-item>
        <el-form-item><el-button type="primary" @click="handleLogin" :loading="loading" size="large" style="width: 100%">登 录</el-button></el-form-item>
      </el-form>
      <div class="login-tip">默认账号: admin / admin123</div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { ElMessage } from 'element-plus';

const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const form = reactive({ username: '', password: '' });

async function handleLogin() {
  if (!form.username || !form.password) return ElMessage.warning('请输入用户名和密码');
  loading.value = true;
  try {
    await userStore.login(form.username, form.password);
    ElMessage.success('登录成功');
    router.push('/dashboard');
  } catch {} finally { loading.value = false; }
}
</script>

<style scoped>
.login-container { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); }
.login-card { width: 400px; padding: 20px; }
.login-header { text-align: center; margin-bottom: 24px; }
.login-header h1 { font-size: 22px; margin: 12px 0 4px; }
.login-header p { color: #909399; margin: 0; }
.login-tip { text-align: center; color: #c0c4cc; font-size: 12px; margin-top: 12px; }
</style>
