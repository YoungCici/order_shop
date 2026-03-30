/**
 * 认证工具（登录态）
 */
import { useUserStore } from '@/store/user.js';

export const isLoggedIn = () => {
  const userStore = useUserStore();
  return userStore.isLoggedIn;
};

export const getCurrentUser = () => {
  const userStore = useUserStore();
  return userStore.user;
};

export const getToken = () => {
  const userStore = useUserStore();
  return userStore.token;
};

export const logout = () => {
  const userStore = useUserStore();
  userStore.logout();
};

export default {
  isLoggedIn,
  getCurrentUser,
  getToken,
  logout,
};
