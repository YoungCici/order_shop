import { api } from './request.js';

export const permissionApi = {
  // 获取权限列表
  getPermissionList(params) {
    return api.get('/permissions', { params });
  },

  // 获取所有权限
  getAllPermissions() {
    return api.get('/permissions/all');
  },

  // 获取权限详情
  getPermissionById(id) {
    return api.get(`/permissions/${id}`);
  },

  // 创建权限
  createPermission(data) {
    return api.post('/permissions', data);
  },

  // 更新权限
  updatePermission(id, data) {
    return api.put(`/permissions/${id}`, data);
  },

  // 删除权限
  deletePermission(id) {
    return api.delete(`/permissions/${id}`);
  },
};

export default permissionApi;
