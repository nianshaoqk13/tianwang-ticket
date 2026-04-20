<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useUserStore } from './stores/user';

onMounted(() => {
  const store = useUserStore();
  if (!store.isLoggedIn && window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
});
</script>

<style>
/* Global card container */
.card-container {
  border-radius: 16px !important;
  border: none !important;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04) !important;
}

.card-container .el-card__body {
  padding: 20px 24px;
}

/* Better table styling */
.el-table {
  border-radius: 12px !important;
  overflow: hidden;
}

.el-table th.el-table__cell {
  background: #fafafa !important;
  font-weight: 600;
  color: #1a1a2e;
}

.el-table tr:hover > td {
  background: #f5f7fa !important;
}

/* Better buttons */
.el-button--primary {
  border-radius: 8px;
  font-weight: 500;
}

.el-button {
  border-radius: 8px;
}

/* Better form items */
.el-form-item__label {
  font-weight: 500;
  color: #1a1a2e;
}

/* Better tags */
.el-tag {
  border-radius: 6px;
  font-weight: 500;
}

/* Better dialogs */
.el-dialog {
  border-radius: 16px !important;
  overflow: hidden;
}

.el-dialog__header {
  padding: 20px 24px;
  border-bottom: 1px solid #f0f0f0;
}

.el-dialog__body {
  padding: 24px;
}

.el-dialog__footer {
  padding: 16px 24px;
  border-top: 1px solid #f0f0f0;
}

/* Better pagination */
.el-pagination {
  --el-pagination-border-radius: 8px;
}

/* Better input */
.el-input__wrapper {
  border-radius: 8px !important;
}

.el-select__wrapper {
  border-radius: 8px !important;
}

/* Better dropdown */
.el-dropdown-menu {
  border-radius: 12px !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1) !important;
}

/* Scrollbar */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #bfbfbf;
}
</style>
