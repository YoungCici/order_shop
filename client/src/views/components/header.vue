<script setup>
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { storeToRefs } from 'pinia';
import { ElMessage, ElMessageBox } from 'element-plus';
import { User, ArrowDown } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/user.js';
const router = useRouter();
const userStore = useUserStore();
const { isLoggedIn, user, isAdmin, canViewAllOrders } = storeToRefs(userStore);

const route = useRoute();
const username = computed(() => user.value?.username || '');
const goManage = () => router.push('/manage/dashboard');
const goOrderMaintain = () => router.push('/manage/order-list');
const isManageIndexPage = computed(() => route.path === '/manage/dashboard');
const isOrderMaintainPage = computed(() => route.path === '/manage/order-list');
const isLoginPage = computed(() => route.path === '/login');
const isRegisterPage = computed(() => route.path === '/register');

const goCustomerLogin = () => router.push('/login');
const goRegister = () => router.push('/register');

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    userStore.logout();
    ElMessage.success('已退出登录');
    router.push('/login');
  } catch {
    /* cancel */
  }
};

const handleCommand = (command) => {
  if (command === 'logout') handleLogout();
};

const goLogo = () => {
  if (isLoggedIn.value || route.path === '/login' || route.path === '/register') {
    router.push('/order/menu');
  } else {
    router.push('/login');
  }
};
</script>

<template>
  <header class="app-header">
    <div class="header-row">
      <img style="width: 45px; cursor: pointer; margin-left: 10px;" src="@/assets/images/pig.png" alt="home" @click="goLogo" />

      <div class="user-info">
        <el-button
          v-if="canViewAllOrders && !isOrderMaintainPage && !isLoginPage && !isRegisterPage"
          class="ghost-btn"
          text
          type="primary"
          @click="goOrderMaintain"
        >
          订单维护
        </el-button>
        <el-button
          v-if="isAdmin && !isManageIndexPage && !isLoginPage && !isRegisterPage"
          class="ghost-btn"
          text
          type="primary"
          @click="goManage"
        >
          数据维护 / 后台
        </el-button>
        <template v-if="isLoggedIn">
          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-icon style="margin-right: 8px;"><User /></el-icon>
              <span>{{ username }}</span>
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <!-- <template v-else>
          <el-button size="small" @click="goCustomerLogin">登录</el-button>
          <el-button type="primary" size="small" @click="goRegister">注册</el-button>
        </template> -->
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2000;
  background-color: var(--el-menu-bg-color, #fff);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.user-info {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  height: 60px;
}

.ghost-btn {
  margin-right: 4px;
}

.user-dropdown {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #303133;
  font-size: 14px;
  padding-left: 8px;
}

.user-dropdown:hover {
  color: #409eff;
}
</style>
