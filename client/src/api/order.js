import { api } from './request.js';

// 订单API
export const orderApi = {
  // 创建订单
  createOrder(data) {
    return api.post('/orders', data);
  },

  // 获取订单列表
  getOrderList(params) {
    return api.get('/orders', { params });
  },

  // 获取订单详情
  getOrderById(id) {
    return api.get(`/orders/${id}`);
  },

  // 取消订单
  cancelOrder(id) {
    return api.put(`/orders/${id}/cancel`);
  },

  // 完成订单
  completeOrder(id) {
    return api.put(`/orders/${id}/complete`);
  },

  // 更新订单状态（管理员）
  updateOrderStatus(id, status) {
    return api.put(`/orders/${id}/status`, { status });
  },

  // 获取所有订单（ADMIN / STAFF）
  getAllOrders(params) {
    return api.get('/orders/admin/all', { params });
  },

  // 批量删除订单（仅 ADMIN）
  batchDeleteOrders(ids) {
    return api.post('/orders/admin/batch-delete', { ids });
  },

  // 更新订单（添加商品）
  updateOrder(id, data) {
    return api.put(`/orders/${id}`, data);
  },

  // 更新订单商品数量
  updateOrderItem(id, itemIndex, quantity) {
    return api.put(`/orders/${id}/items/${itemIndex}`, { quantity });
  },

  // 删除订单商品
  deleteOrderItem(id, itemIndex) {
    return api.delete(`/orders/${id}/items/${itemIndex}`);
  },
};

export default orderApi;
