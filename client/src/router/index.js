import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from '@/store/user.js';
import { getPostLoginPath } from '@/utils/authRouting.js';

const routes = [
  {
    path: '/',
    component: () => import('../views/index.vue'),
    children: [
      { path: '', redirect: '/index' },
      { path: 'index', component: () => import('../views/home/index.vue') },
      { path: 'login', component: () => import('../views/login.vue') },
      { path: 'register', component: () => import('../views/register.vue') },
      { path: 'manage/dashboard', meta: { requiresAdmin: true }, component: () => import('../views/manage/dashboard.vue') },
      { path: 'manage/users', meta: { requiresAdmin: true }, component: () => import('../views/manage/users.vue') },
      { path: 'manage/dict', meta: { requiresAdmin: true }, component: () => import('../views/manage/dict.vue') },
      { path: 'manage/menu', meta: { requiresAdmin: true }, component: () => import('../views/manage/menu.vue') },
      { path: 'manage/role', meta: { requiresAdmin: true }, component: () => import('../views/manage/role.vue') },
      { path: 'manage/permission', meta: { requiresAdmin: true }, component: () => import('../views/manage/permission.vue') },
      { path: 'manage/nav-menu-config', meta: { requiresAdmin: true }, component: () => import('../views/manage/nav-menu-config.vue') },
      { path: 'manage/user-role', meta: { requiresAdmin: true }, component: () => import('../views/manage/user-role.vue') },
      { path: 'manage/order-list', meta: { requiresOrderManage: true }, component: () => import('../views/manage/orderList.vue') },
      { path: 'order/list', component: () => import('../views/order/list.vue') },
      { path: 'order/detail', component: () => import('../views/order/detail.vue') },
      { path: 'order/menu', component: () => import('../views/menu.vue') },
      { path: 'order/menu/:id', component: () => import('../views/menu.vue') },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore();

  if (to.matched.some((r) => r.meta.requiresOrderManage)) {
    if (!userStore.isLoggedIn) {
      next({ path: '/login', query: { redirect: to.fullPath } });
      return;
    }
    if (!userStore.user) {
      const ok = await userStore.fetchUserInfo();
      if (!ok || !userStore.user) {
        next({ path: '/login', query: { redirect: to.fullPath } });
        return;
      }
    }
    if (!userStore.canViewAllOrders) {
      next({ path: getPostLoginPath(userStore.roleCodes) });
      return;
    }
    next();
    return;
  }

  if (to.matched.some((r) => r.meta.requiresAdmin)) {
    if (!userStore.isLoggedIn) {
      next({ path: '/login', query: { redirect: to.fullPath } });
      return;
    }
    if (!userStore.user) {
      const ok = await userStore.fetchUserInfo();
      if (!ok || !userStore.user) {
        next({ path: '/login', query: { redirect: to.fullPath } });
        return;
      }
    }
    if (!userStore.isAdmin) {
      next({ path: getPostLoginPath(userStore.roleCodes) });
      return;
    }
    next();
    return;
  }

  if (to.path === '/login' || to.path === '/register') {
    if (!userStore.isLoggedIn) {
      next();
      return;
    }
    if (!userStore.user) {
      await userStore.fetchUserInfo();
    }
    if (userStore.user) {
      next({ path: getPostLoginPath(userStore.roleCodes) });
      return;
    }
    next();
    return;
  }

  next();
});

export default router;
