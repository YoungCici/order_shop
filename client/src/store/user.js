import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import userApi from '@/api/user.js';

/** 统一挂上 roleCodes，兼容仅含 roles / rolesName 的旧缓存 */
function withRoleCodes(raw) {
  if (!raw) return null;
  if (Array.isArray(raw.roleCodes) && raw.roleCodes.length > 0) {
    return { ...raw, roleCodes: [...raw.roleCodes] };
  }
  if (Array.isArray(raw.rolesName) && raw.rolesName.length > 0) {
    return { ...raw, roleCodes: raw.rolesName.filter(Boolean) };
  }
  const fromRoles = (raw.roles || [])
    .map((r) => (r && typeof r === 'object' ? r.code : null))
    .filter(Boolean);
  return { ...raw, roleCodes: fromRoles };
}

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '');
  const user = ref(null);
  const isInitialized = ref(false);
  const isLoggedIn = computed(() => !!token.value);
  const roleCodes = computed(() => {
    const u = user.value;
    if (!u) return [];
    if (Array.isArray(u.roleCodes) && u.roleCodes.length > 0) return u.roleCodes;
    if (Array.isArray(u.rolesName) && u.rolesName.length > 0) return u.rolesName.filter(Boolean);
    return (u.roles || []).map((r) => (r && typeof r === 'object' ? r.code : null)).filter(Boolean);
  });

  const isAdmin = computed(() => roleCodes.value.includes('ADMIN'));
  const canViewAllOrders = computed(
    () => roleCodes.value.includes('ADMIN') || roleCodes.value.includes('STAFF')
  );

  const login = async (phone, password, code, loginType = 'password') => {
    try {
      const response = await userApi.login({ phone, password, code, loginType });
      if (response.success) {
        token.value = response.data.token;
        user.value = withRoleCodes(response.data.user);
        localStorage.setItem('token', token.value);
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || '登录失败' };
      }
    } catch (error) {
      console.error('登录失败:', error);
      return { success: false, message: error.message || '登录失败' };
    }
  };

  const register = async (username, phone, password, code) => {
    try {
      const response = await userApi.register({ username, phone, password, code });
      if (response.success) {
        token.value = response.data.token;
        user.value = withRoleCodes(response.data.user);
        localStorage.setItem('token', token.value);
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || '注册失败' };
      }
    } catch (error) {
      console.error('注册失败:', error);
      return { success: false, message: error.message || '注册失败' };
    }
  };

  const logout = () => {
    token.value = '';
    user.value = null;
    isInitialized.value = false;
    localStorage.removeItem('token');
  };

  const fetchUserInfo = async () => {
    if (!token.value) {
      console.warn('fetchUserInfo: token 不存在');
      return false;
    }
    try {
      const response = await userApi.getCurrentUser();
      if (response.success) {
        user.value = withRoleCodes(response.data.user);
        return true;
      } else {
        console.warn('fetchUserInfo: 获取用户信息失败，清除 token');
        logout();
        return false;
      }
    } catch (error) {
      console.error('获取用户信息失败:', error);
      if (error.response?.status === 401 || error.status === 401) {
        console.warn('fetchUserInfo: token 无效（401），清除 token');
        logout();
      }
      return false;
    }
  };

  const init = async () => {
    if (token.value) {
      await fetchUserInfo();
    }
    isInitialized.value = true;
  };

  return {
    token,
    user,
    roleCodes,
    isAdmin,
    canViewAllOrders,
    isLoggedIn,
    isInitialized,
    login,
    register,
    logout,
    fetchUserInfo,
    init,
  };
}, {
  persist: true,
});
