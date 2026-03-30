import { api } from './request.js';

// 菜单API
export const menuApi = {
  // 获取菜单列表
  getMenuList(params) {
    return api.get('/menus', { params });
  },

  // 获取菜单详情
  getMenuById(id) {
    return api.get(`/menus/${id}`);
  },

  // 创建菜单
  createMenu(data) {
    return api.post('/menus', data);
  },

  // 更新菜单
  updateMenu(id, data) {
    return api.put(`/menus/${id}`, data);
  },

  // 删除菜单
  deleteMenu(id) {
    return api.delete(`/menus/${id}`);
  },

  // 切换菜单状态
  toggleMenuStatus(id) {
    return api.patch(`/menus/${id}/status`);
  },
};

export default menuApi;
