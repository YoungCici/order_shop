import { api } from './request.js';

export const navMenuConfigApi = {
  getList(params) {
    return api.get('/nav-menu-configs', { params });
  },

  getAll() {
    return api.get('/nav-menu-configs/all');
  },

  getTree(params) {
    return api.get('/nav-menu-configs/tree', { params });
  },

  /** 顶栏动态菜单，无需登录 */
  getPublicTree() {
    return api.get('/nav-menu-configs/public-tree');
  },

  getById(id) {
    return api.get(`/nav-menu-configs/${id}`);
  },

  create(data) {
    return api.post('/nav-menu-configs', data);
  },

  update(id, data) {
    return api.put(`/nav-menu-configs/${id}`, data);
  },

  remove(id) {
    return api.delete(`/nav-menu-configs/${id}`);
  },
};

export default navMenuConfigApi;
