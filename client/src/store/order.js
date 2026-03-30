import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import orderApi from '@/api/order.js';

export const useOrderStore = defineStore('order', () => {
  // 购物车商品列表
  const cartItems = ref([]);
  
  // 当前订单
  const currentOrder = ref(null);
  
  // 订单列表
  const orderList = ref([]);

  // 继续加菜的订单ID和原订单商品
  const continueOrderId = ref(null);
  const originalOrderItems = ref([]);

  // 计算总价
  const totalPrice = computed(() => {
    return cartItems.value.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
  });

  // 计算商品总数
  const totalQuantity = computed(() => {
    return cartItems.value.reduce((sum, item) => {
      return sum + item.quantity;
    }, 0);
  });

  // 添加商品到购物车
  const addToCart = (menuItem) => {
    const existingItem = cartItems.value.find(item => item.id === menuItem._id || item.id === menuItem.id);
    
    if (existingItem) {
      // 如果已存在，增加数量
      existingItem.quantity += 1;
    } else {
      // 如果不存在，添加新商品
      cartItems.value.push({
        id: menuItem._id || menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        image: menuItem.image || menuItem.images?.[0] || '',
        images: menuItem.images || [],
        category: menuItem.category,
        spiciness: menuItem.spiciness,
        description: menuItem.description,
        quantity: 1,
        selected: true, // 默认选中
      });
    }
  };

  // 从购物车移除商品
  const removeFromCart = (itemId) => {
    const index = cartItems.value.findIndex(item => item.id === itemId);
    if (index > -1) {
      cartItems.value.splice(index, 1);
    }
  };

  // 更新商品数量
  const updateQuantity = (itemId, quantity) => {
    const item = cartItems.value.find(item => item.id === itemId);
    if (item) {
      if (quantity <= 0) {
        removeFromCart(itemId);
      } else {
        item.quantity = quantity;
      }
    }
  };

  // 切换商品选中状态
  const toggleSelect = (itemId) => {
    const item = cartItems.value.find(item => item.id === itemId);
    if (item) {
      item.selected = !item.selected;
    }
  };

  // 全选/取消全选
  const toggleSelectAll = (selected) => {
    cartItems.value.forEach(item => {
      item.selected = selected;
    });
  };

  // 获取选中的商品
  const getSelectedItems = computed(() => {
    return cartItems.value.filter(item => item.selected);
  });

  // 计算选中商品的总价
  const selectedTotalPrice = computed(() => {
    return getSelectedItems.value.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
  });

  // 清空购物车
  const clearCart = () => {
    cartItems.value = [];
  };

  // 创建订单（调用后端API）
  const createOrder = async (remark = '') => {
    // 如果是继续加菜，更新原订单而不是创建新订单
    if (continueOrderId.value && originalOrderItems.value.length > 0) {
      const selectedItems = getSelectedItems.value;
      if (selectedItems.length === 0) {
        return { success: false, message: '请至少选择一件商品' };
      }

      try {
        // 调用更新订单接口
        const response = await orderApi.updateOrder(continueOrderId.value, {
          items: selectedItems.map(item => ({
            menuId: item.id,
            quantity: item.quantity,
          })),
        });

        if (response.success) {
          const order = response.data.order;
          // 更新本地订单列表
          const orderIndex = orderList.value.findIndex(o => 
            (o._id === order._id) || (o.id === order._id || o.id === order.id)
          );
          if (orderIndex !== -1) {
            orderList.value[orderIndex] = order;
          } else {
            orderList.value.unshift(order);
          }
          currentOrder.value = order;
          // 清除继续加菜状态
          clearContinueOrder();
          // 从购物车中移除已下单的商品
          selectedItems.forEach(item => {
            removeFromCart(item.id);
          });
          return { success: true, message: response.message || '订单更新成功', data: order };
        } else {
          return { success: false, message: response.message || '订单更新失败' };
        }
      } catch (error) {
        console.error('更新订单失败:', error);
        return { success: false, message: error.message || '更新订单失败' };
      }
    } else {
      // 普通下单：创建新订单
      const selectedItems = getSelectedItems.value;
      if (selectedItems.length === 0) {
        return { success: false, message: '请至少选择一件商品' };
      }

      try {
        const response = await orderApi.createOrder({
          items: selectedItems.map(item => ({
            menuId: item.id,
            quantity: item.quantity,
          })),
          remark,
        });

        if (response.success) {
          const order = response.data.order;
          orderList.value.unshift(order);
          currentOrder.value = order;
          selectedItems.forEach(item => {
            removeFromCart(item.id);
          });
          return { success: true, message: response.message || '订单创建成功', data: order };
        } else {
          return { success: false, message: response.message || '订单创建失败' };
        }
      } catch (error) {
        console.error('创建订单失败:', error);
        return { success: false, message: error.message || '创建订单失败' };
      }
    }
  };

  // 更新订单商品数量
  const updateOrderItemQuantity = async (orderId, itemIndex, quantity) => {
    try {
      const response = await orderApi.updateOrderItem(orderId, itemIndex, quantity);
      if (response.success) {
        const order = response.data.order;
        // 更新本地订单列表
        const orderIndex = orderList.value.findIndex(o => 
          (o._id === order._id) || (o.id === order._id || o.id === order.id)
        );
        if (orderIndex !== -1) {
          orderList.value[orderIndex] = order;
        }
        return { success: true, message: response.message || '商品数量更新成功', data: order };
      } else {
        return { success: false, message: response.message || '商品数量更新失败' };
      }
    } catch (error) {
      console.error('更新订单商品数量失败:', error);
      return { success: false, message: error.message || '更新订单商品数量失败' };
    }
  };

  // 删除订单商品
  const deleteOrderItem = async (orderId, itemIndex) => {
    try {
      const response = await orderApi.deleteOrderItem(orderId, itemIndex);
      if (response.success) {
        const order = response.data.order;
        // 更新本地订单列表
        const orderIndex = orderList.value.findIndex(o => 
          (o._id === order._id) || (o.id === order._id || o.id === order.id)
        );
        if (orderIndex !== -1) {
          orderList.value[orderIndex] = order;
        }
        return { success: true, message: response.message || '商品删除成功', data: order };
      } else {
        return { success: false, message: response.message || '商品删除失败' };
      }
    } catch (error) {
      console.error('删除订单商品失败:', error);
      return { success: false, message: error.message || '删除订单商品失败' };
    }
  };

  // 取消订单（调用后端API）
  const cancelOrder = async (orderId) => {
    try {
      const response = await orderApi.cancelOrder(orderId);
      if (response.success) {
        // 更新本地订单列表
        const order = orderList.value.find(o => o._id === orderId || o.id === orderId);
        if (order) {
          order.status = 'cancelled';
          order.updatedAt = response.data.order.updatedAt;
        }
        return { success: true, message: response.message || '订单已取消' };
      } else {
        return { success: false, message: response.message || '取消订单失败' };
      }
    } catch (error) {
      console.error('取消订单失败:', error);
      return { success: false, message: error.message || '取消订单失败' };
    }
  };

  // 完成订单（调用后端API）
  const completeOrder = async (orderId) => {
    try {
      const response = await orderApi.completeOrder(orderId);
      if (response.success) {
        // 更新本地订单列表
        const order = orderList.value.find(o => o._id === orderId || o.id === orderId);
        if (order) {
          order.status = 'completed';
          order.updatedAt = response.data.order.updatedAt;
        }
        return { success: true, message: response.message || '订单已完成' };
      } else {
        return { success: false, message: response.message || '完成订单失败' };
      }
    } catch (error) {
      console.error('完成订单失败:', error);
      return { success: false, message: error.message || '完成订单失败' };
    }
  };

  // 获取订单详情（从本地或后端API）
  const getOrderById = async (orderId) => {
    // 先从本地查找
    let order = orderList.value.find(o => o._id === orderId || o.id === orderId);
    
    // 如果本地没有，从后端获取
    if (!order) {
      try {
        const response = await orderApi.getOrderById(orderId);
        if (response.success) {
          order = response.data.order;
          // 添加到本地列表（如果不存在）
          const existingIndex = orderList.value.findIndex(o => 
            (o._id === order._id) || (o.id === order.id || o.id === order._id)
          );
          if (existingIndex === -1) {
            orderList.value.push(order);
          } else {
            orderList.value[existingIndex] = order;
          }
        }
      } catch (error) {
        console.error('获取订单详情失败:', error);
        return null;
      }
    }
    
    return order || null;
  };

  // 获取订单列表（从后端API）
  const fetchOrderList = async (params = {}) => {
    try {
      const response = await orderApi.getOrderList(params);
      if (response.success) {
        orderList.value = response.data.list || [];
        return { success: true, data: response.data };
      } else {
        return { success: false, message: response.message || '获取订单列表失败' };
      }
    } catch (error) {
      console.error('获取订单列表失败22:', error);
      return { success: false, message: error.message || '获取订单列表失败' };
    }
  };

  // 继续加菜（保存原订单商品，但不加入购物车）
  const continueAddItems = async (orderId) => {
    try {
      const order = await getOrderById(orderId);
      if (!order) {
        return { success: false, message: '订单不存在' };
      }

      // 只能继续加菜待处理或已确认的订单
      if (order.status !== 'pending' && order.status !== 'confirmed') {
        return { success: false, message: '该订单已完成或已取消，无法继续加菜' };
      }

      if (order.items && order.items.length > 0) {
        // 保存继续加菜的订单ID和原订单商品（不加入购物车）
        continueOrderId.value = orderId;
        originalOrderItems.value = order.items.map(item => ({
          menuId: item.menuId,
          name: item.name,
          price: item.price,
          image: item.image || '',
          quantity: item.quantity,
          category: item.category,
          spiciness: item.spiciness,
        }));

        // 注意：原订单商品不加入购物车，只在购物车抽屉中显示
        // 这样菜单页面的商品状态不会被影响
        return { success: true, message: '已加载原订单商品', order };
      }
      return { success: false, message: '订单商品列表为空' };
    } catch (error) {
      console.error('继续加菜失败:', error);
      return { success: false, message: error.message || '继续加菜失败' };
    }
  };

  // 清除继续加菜状态
  const clearContinueOrder = () => {
    continueOrderId.value = null;
    originalOrderItems.value = [];
  };

  // 获取原订单商品（用于显示）
  const getOriginalOrderItems = computed(() => {
    return originalOrderItems.value;
  });

  // 获取新加入的商品（购物车中非原订单的商品）
  const getNewAddedItems = computed(() => {
    return cartItems.value.filter(item => !item.isOriginalOrderItem);
  });

  return {
    cartItems,
    currentOrder,
    orderList,
    continueOrderId,
    originalOrderItems,
    totalPrice,
    totalQuantity,
    getSelectedItems,
    selectedTotalPrice,
    getOriginalOrderItems,
    getNewAddedItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    toggleSelect,
    toggleSelectAll,
    clearCart,
    createOrder,
    cancelOrder,
    completeOrder,
    getOrderById,
    fetchOrderList,
    continueAddItems,
    clearContinueOrder,
    updateOrderItemQuantity,
    deleteOrderItem,
  };
}, {
  persist: true, // 持久化存储
});
