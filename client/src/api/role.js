import { api } from './request.js';

export const roleApi = {
  // 获取角色列表
  getRoleList(params) {
    return api.get('/roles', { params });
  },

  // 获取所有角色
  getAllRoles() {
    return api.get('/roles/all');
  },

  // 获取角色详情
  getRoleById(id) {
    return api.get(`/roles/${id}`);
  },

  // 创建角色
  createRole(data) {
    return api.post('/roles', data);
  },

  // 更新角色
  updateRole(id, data) {
    return api.put(`/roles/${id}`, data);
  },

  // 删除角色
  deleteRole(id) {
    return api.delete(`/roles/${id}`);
  },
};

export default roleApi;
