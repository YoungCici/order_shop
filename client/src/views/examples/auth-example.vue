<!-- 登录状态判断示例 -->
<script setup>
import { computed, onMounted } from 'vue';
import { useUserStore } from '@/store/user.js';
import { isLoggedIn, getCurrentUser, getToken } from '@/utils/auth.js';

const userStore = useUserStore();
const isLoggedIn1 = computed(() => userStore.isLoggedIn);
const user = computed(() => userStore.user);
const token = computed(() => userStore.token);

const isLoggedIn2 = computed(() => isLoggedIn());
const currentUser = computed(() => getCurrentUser());
const currentToken = computed(() => getToken());

onMounted(() => {
  console.log('登录状态:', isLoggedIn1.value);
  console.log('用户信息:', user.value);
  console.log('Token:', token.value);
});
</script>

<template>
  <div class="auth-example">
    <h2>登录状态判断示例</h2>

    <div v-if="isLoggedIn1">
      <h3>已登录</h3>
      <p>用户名: {{ user?.username }}</p>
      <p>手机号: {{ user?.phone }}</p>
      <p>Token: {{ token ? token.substring(0, 20) + '...' : '无' }}</p>
    </div>

    <div v-else>
      <h3>未登录</h3>
      <p>请先登录</p>
    </div>

    <div>
      <h3>使用工具函数判断</h3>
      <p>登录状态: {{ isLoggedIn2 ? '已登录' : '未登录' }}</p>
      <p>当前用户: {{ currentUser?.username || '无' }}</p>
    </div>
  </div>
</template>

<style scoped>
.auth-example {
  padding: 20px;
}
</style>
