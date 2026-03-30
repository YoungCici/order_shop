import { api } from './request.js';

// 用户API
export const userApi = {
  // 用户注册
  register(data) {
    return api.post('/users/register', data);
  },

  // 用户登录（支持密码登录和验证码登录）
  login(data) {
    return api.post('/users/login', data);
  },

  // 获取当前用户信息
  getCurrentUser() {
    return api.get('/users/me');
  },

  // 获取所有用户（管理员）
  getAllUsers(params) {
    return api.get('/users/all', { params });
  },

  // 分配用户角色
  assignUserRoles(userId, roles) {
    return api.put(`/users/${userId}/roles`, { roles });
  },

  // 发送验证码
  sendSmsCode(phone) {
    return api.post('/sms/send', { phone });
  },
};

export default userApi;
