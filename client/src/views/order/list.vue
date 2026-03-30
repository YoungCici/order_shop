<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox, ElInputNumber } from 'element-plus';
import { ShoppingCart, Plus, View, Delete, Edit, Check } from '@element-plus/icons-vue';
import { storeToRefs } from 'pinia';
import { useOrderStore } from '@/store/order.js';
import { useUserStore } from '@/store/user.js';

const router = useRouter();
const orderStore = useOrderStore();
const userStore = useUserStore();
const { canViewAllOrders, isAdmin } = storeToRefs(userStore);

const loading = ref(false);
const orderLoading = ref(false);

// 获取图片URL
const getImageUrl = (image) => {
  if (!image) return '';
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }
  if (image.startsWith('/uploads/')) {
    return `http://localhost:3000${image}`;
  }
  return `http://localhost:3000/uploads/${image}`;
};

// 获取订单状态标签
const getStatusLabel = (status) => {
  const statusMap = {
    pending: { label: '待处理', type: 'warning' },
    confirmed: { label: '已确认', type: 'success' },
    cancelled: { label: '已取消', type: 'info' },
    completed: { label: '已完成', type: 'success' },
  };
  return statusMap[status] || { label: '未知', type: 'info' };
};

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};

// 全选/取消全选
const selectAll = computed({
  get: () => {
    return orderStore.cartItems.length > 0 && orderStore.cartItems.every(item => item.selected);
  },
  set: (value) => {
    orderStore.toggleSelectAll(value);
  }
});

// 创建订单
const handleCreateOrder = async () => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再下单');
    router.push({ path: '/login', query: { redirect: '/order/list' } });
    return;
  }
  const selectedItems = orderStore.getSelectedItems;
  if (selectedItems.length === 0) {
    ElMessage.warning('请至少选择一件商品');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确认下单？共 ${selectedItems.length} 件商品，总价 ¥${orderStore.selectedTotalPrice.toFixed(2)}`,
      '确认下单',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'info',
      }
    );

    loading.value = true;
    const result = await orderStore.createOrder();
    if (result.success) {
      ElMessage.success(result.message);
      // 刷新订单列表
      await fetchOrderList();
    } else {
      ElMessage.error(result.message);
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error('下单失败:', err);
    }
  } finally {
    loading.value = false;
  }
};

// 取消订单
const handleCancelOrder = async (order) => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录');
    router.push({ path: '/login', query: { redirect: '/order/list' } });
    return;
  }
  try {
    await ElMessageBox.confirm(
      '确定要取消这个订单吗？',
      '取消订单',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    const orderId = order._id || order.id;
    const result = await orderStore.cancelOrder(orderId);
    if (result.success) {
      ElMessage.success(result.message);
      // 刷新订单列表
      await fetchOrderList();
    } else {
      ElMessage.error(result.message);
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error('取消订单失败:', err);
    }
  }
};

// 查看订单详情
const handleViewDetail = (order) => {
  const orderId = order._id || order.id;
  router.push({
    path: '/order/detail',
    query: { id: orderId }
  });
};

// 点击商品跳转到订单详情
const handleItemClick = (order, item) => {
  const orderId = order._id || order.id;
  router.push({
    path: '/order/detail',
    query: { id: orderId, itemId: item.menuId || item.id }
  });
};

// 继续加菜
const handleContinueAdd = async (order) => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录');
    router.push({ path: '/login', query: { redirect: '/order/list' } });
    return;
  }
  const orderId = order._id || order.id;
  try {
    const result = await orderStore.continueAddItems(orderId);
    if (result.success) {
      ElMessage.success(result.message);
      // 跳转到菜单页面，带上订单ID
      router.push({
        path: '/order/menu',
        query: { continueOrderId: orderId }
      });
    } else {
      ElMessage.error(result.message);
    }
  } catch (error) {
    console.error('继续加菜失败:', error);
    ElMessage.error('继续加菜失败');
  }
};

// 获取订单列表
const fetchOrderList = async () => {
  orderLoading.value = true;
  try {
    if (!userStore.isLoggedIn) {
      orderStore.orderList = [];
      return;
    }
    await orderStore.fetchOrderList();
  } catch (error) {
    console.error('获取订单列表失败11:', error);
  } finally {
    orderLoading.value = false;
  }
};

onMounted(() => {
  fetchOrderList();
});

watch(
  () => userStore.isLoggedIn,
  (logged) => {
    if (logged) fetchOrderList();
    else {
      orderStore.orderList = [];
    }
  }
);

// 更新商品数量
const updateQuantity = (itemId, quantity) => {
  if (quantity <= 0) {
    orderStore.removeFromCart(itemId);
  } else {
    orderStore.updateQuantity(itemId, quantity);
  }
};

// 删除购物车商品
const removeCartItem = (itemId) => {
  orderStore.removeFromCart(itemId);
  ElMessage.success('已移除');
};

// 编辑订单商品数量
const editingItemIndex = ref({});

const startEditItem = (order, itemIndex) => {
  const orderId = order._id || order.id;
  if (!editingItemIndex.value[orderId]) {
    editingItemIndex.value[orderId] = {};
  }
  editingItemIndex.value[orderId][itemIndex] = true;
};

const cancelEditItem = (order, itemIndex) => {
  const orderId = order._id || order.id;
  if (editingItemIndex.value[orderId]) {
    delete editingItemIndex.value[orderId][itemIndex];
  }
};

const saveEditItem = async (order, itemIndex, newQuantity) => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录');
    router.push({ path: '/login', query: { redirect: '/order/list' } });
    return;
  }
  const orderId = order._id || order.id;
  if (newQuantity <= 0) {
    ElMessage.warning('商品数量必须大于0');
    return;
  }

  try {
    const result = await orderStore.updateOrderItemQuantity(orderId, itemIndex, newQuantity);
    if (result.success) {
      ElMessage.success(result.message);
      cancelEditItem(order, itemIndex);
      // 刷新订单列表
      await fetchOrderList();
    } else {
      ElMessage.error(result.message);
    }
  } catch (error) {
    console.error('更新商品数量失败:', error);
    ElMessage.error('更新商品数量失败');
  }
};

// 删除订单商品
const handleDeleteOrderItem = async (order, itemIndex) => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录');
    router.push({ path: '/login', query: { redirect: '/order/list' } });
    return;
  }
  try {
    await ElMessageBox.confirm(
      '确定要删除这个商品吗？',
      '删除商品',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    const orderId = order._id || order.id;
    const result = await orderStore.deleteOrderItem(orderId, itemIndex);
    if (result.success) {
      ElMessage.success(result.message);
      // 刷新订单列表
      await fetchOrderList();
    } else {
      ElMessage.error(result.message);
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error('删除商品失败:', err);
    }
  }
};

// 完成订单
const handleCompleteOrder = async (order) => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录');
    router.push({ path: '/login', query: { redirect: '/order/list' } });
    return;
  }
  try {
    await ElMessageBox.confirm(
      '确定要完成这个订单吗？',
      '完成订单',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info',
      }
    );

    const orderId = order._id || order.id;
    const result = await orderStore.completeOrder(orderId);
    if (result.success) {
      ElMessage.success(result.message);
      // 刷新订单列表
      await fetchOrderList();
    } else {
      ElMessage.error(result.message);
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error('完成订单失败:', err);
    }
  }
};

// 检查订单是否可以编辑（订单完成前）
const canEditOrder = (order) => {
  return order.status === 'pending' || order.status === 'confirmed';
};

// 检查是否正在编辑
const isEditing = (order, itemIndex) => {
  const orderId = order._id || order.id;
  return editingItemIndex.value[orderId]?.[itemIndex] === true;
};
</script>

<template>
  <div class="order-list-page">
    <div class="page-header">
      <h2 class="page-title">订单管理</h2>
    </div>

    <el-alert
      v-if="!userStore.isLoggedIn"
      type="info"
      :closable="false"
      show-icon
      class="guest-hint"
      title="访客模式：无需登录即可浏览本页、管理购物车；登录后可同步服务器订单并提交下单。"
    />

    <div class="page-content">
      <!-- 购物车区域 -->
      <el-card class="cart-section" shadow="never">
        <template #header>
          <div class="cart-header">
            <span class="section-title">购物车</span>
            <el-button
              type="primary"
              :icon="ShoppingCart"
              :disabled="orderStore.getSelectedItems.length === 0 || loading"
              :loading="loading"
              @click="handleCreateOrder"
            >
              下单 (¥{{ orderStore.selectedTotalPrice.toFixed(2) }})
            </el-button>
          </div>
        </template>

        <div v-if="orderStore.cartItems.length === 0" class="empty-cart">
          <el-empty description="购物车是空的" />
          <el-button type="primary" @click="router.push('/order/menu')">
            去点餐
          </el-button>
        </div>

        <div v-else>
          <div class="cart-select-all">
            <el-checkbox v-model="selectAll">全选</el-checkbox>
            <span class="cart-total">
              已选 {{ orderStore.getSelectedItems.length }} 件，合计 ¥{{ orderStore.selectedTotalPrice.toFixed(2) }}
            </span>
          </div>

          <div class="cart-items">
            <div
              v-for="item in orderStore.cartItems"
              :key="item.id"
              class="cart-item"
            >
              <el-checkbox
                :model-value="item.selected"
                @update:model-value="orderStore.toggleSelect(item.id)"
              />
              
              <el-image
                :src="getImageUrl(item.image)"
                fit="cover"
                class="item-image"
                lazy
              >
                <template #error>
                  <div class="image-error">无图</div>
                </template>
              </el-image>

              <div class="item-info">
                <div class="item-name">{{ item.name }}</div>
                <div class="item-price">¥{{ item.price.toFixed(2) }}</div>
              </div>

              <div class="item-quantity">
                <el-button
                  size="small"
                  :disabled="item.quantity <= 1"
                  @click="updateQuantity(item.id, item.quantity - 1)"
                >
                  -
                </el-button>
                <span class="quantity-text">{{ item.quantity }}</span>
                <el-button
                  size="small"
                  @click="updateQuantity(item.id, item.quantity + 1)"
                >
                  +
                </el-button>
              </div>

              <div class="item-subtotal">
                ¥{{ (item.price * item.quantity).toFixed(2) }}
              </div>

              <el-button
                type="danger"
                :icon="Delete"
                size="small"
                text
                @click="removeCartItem(item.id)"
              >
                删除
              </el-button>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 订单列表区域 -->
      <el-card class="orders-section" shadow="never" v-loading="orderLoading">
        <template #header>
          <span class="section-title">订单列表</span>
        </template>

        <div v-if="!orderLoading && orderStore.orderList.length === 0" class="empty-orders">
          <el-empty description="暂无订单" />
        </div>

        <div v-else class="orders-list">
          <div
            v-for="order in orderStore.orderList"
            :key="order._id || order.id"
            class="order-item"
          >
            <div class="order-header">
              <div class="order-info">
                <span class="order-id">订单号: {{ order.orderNumber || order.id }}</span>
                <el-tag :type="getStatusLabel(order.status).type" size="small">
                  {{ getStatusLabel(order.status).label }}
                </el-tag>
                <span v-if="canViewAllOrders" class="order-user">
                  用户: {{ order.userId?.username || order.userId?.phone || '—' }}
                </span>
              </div>
              <div class="order-time">{{ formatDate(order.createdAt) }}</div>
            </div>

            <div class="order-items">
              <div
                v-for="(orderItem, index) in order.items"
                :key="index"
                class="order-item-row"
                :class="{ 'clickable': !isEditing(order, index) && !canEditOrder(order) }"
                @click="!isEditing(order, index) && !canEditOrder(order) && handleItemClick(order, orderItem)"
              >
                <el-image
                  :src="getImageUrl(orderItem.image)"
                  fit="cover"
                  class="order-item-image"
                  lazy
                >
                  <template #error>
                    <div class="image-error-small">无图</div>
                  </template>
                </el-image>
                <div class="order-item-info">
                  <div class="order-item-name">{{ orderItem.name }}</div>
                  <div class="order-item-detail">
                    <template v-if="isEditing(order, index)">
                      <el-input-number
                        v-model="orderItem.quantity"
                        :min="1"
                        :max="999"
                        size="small"
                        style="width: 100px"
                        @keyup.enter="saveEditItem(order, index, orderItem.quantity)"
                      />
                    </template>
                    <template v-else>
                      ¥{{ orderItem.price.toFixed(2) }} × {{ orderItem.quantity }}
                    </template>
                  </div>
                </div>
                <div class="order-item-total">
                  ¥{{ (orderItem.price * orderItem.quantity).toFixed(2) }}
                </div>
                <div v-if="canEditOrder(order)" class="order-item-actions">
                  <template v-if="isEditing(order, index)">
                    <el-button
                      type="success"
                      size="small"
                      text
                      @click="saveEditItem(order, index, orderItem.quantity)"
                    >
                      保存
                    </el-button>
                    <el-button
                      size="small"
                      text
                      @click="cancelEditItem(order, index)"
                    >
                      取消
                    </el-button>
                  </template>
                  <template v-else>
                    <el-button
                      type="primary"
                      :icon="Edit"
                      size="small"
                      text
                      @click.stop="startEditItem(order, index)"
                    >
                      编辑
                    </el-button>
                    <el-button
                      v-if="isAdmin"
                      type="danger"
                      :icon="Delete"
                      size="small"
                      text
                      @click.stop="handleDeleteOrderItem(order, index)"
                    >
                      删除
                    </el-button>
                  </template>
                </div>
              </div>
            </div>

            <div class="order-footer">
              <div class="order-total">
                总计: <span class="total-price">¥{{ (order.totalPrice || 0).toFixed(2) }}</span>
              </div>
              <div class="order-actions">
                <el-button
                  type="primary"
                  :icon="View"
                  size="small"
                  @click="handleViewDetail(order)"
                >
                  查看详情
                </el-button>
                <el-button
                  v-if="order.status === 'pending' || order.status === 'confirmed'"
                  type="danger"
                  :icon="Delete"
                  size="small"
                  @click="handleCancelOrder(order)"
                >
                  取消订单
                </el-button>
                <el-button
                  v-if="order.status === 'pending' || order.status === 'confirmed'"
                  type="success"
                  :icon="Check"
                  size="small"
                  @click="handleCompleteOrder(order)"
                >
                  完成订单
                </el-button>
                <el-button
                  v-if="order.status === 'pending' || order.status === 'confirmed'"
                  type="success"
                  :icon="Plus"
                  size="small"
                  @click="handleContinueAdd(order)"
                >
                  继续加菜
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.order-list-page {
  padding: 24px;
  min-height: 100vh;
  background: #f5f7fa;
}

.guest-hint {
  margin-bottom: 16px;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.page-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.cart-section,
.orders-section {
  background: #fff;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.empty-cart,
.empty-orders {
  padding: 40px;
  text-align: center;
}

.cart-select-all {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 16px;
}

.cart-total {
  color: #606266;
  font-size: 14px;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  transition: all 0.3s;
}

.cart-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.item-image {
  width: 80px;
  height: 80px;
  border-radius: 4px;
  flex-shrink: 0;
}

.image-error {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  color: #606266;
  font-size: 12px;
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
}

.item-price {
  font-size: 14px;
  color: #f56c6c;
  font-weight: bold;
}

.item-quantity {
  display: flex;
  align-items: center;
  gap: 12px;
}

.quantity-text {
  min-width: 30px;
  text-align: center;
  font-weight: bold;
}

.item-subtotal {
  font-size: 16px;
  font-weight: bold;
  color: #f56c6c;
  min-width: 80px;
  text-align: right;
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.order-item {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  background: #fff;
  transition: all 0.3s;
}

.order-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 12px;
}

.order-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-id {
  font-size: 14px;
  color: #606266;
}

.order-user {
  font-size: 12px;
  color: #909399;
}

.order-time {
  font-size: 12px;
  color: #606266;
}

.order-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.order-item-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  background: #fafafa;
  border-radius: 4px;
  transition: all 0.3s;
}

.order-item-row.clickable {
  cursor: pointer;
}

.order-item-row.clickable:hover {
  background: #f0f0f0;
  transform: translateX(4px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.order-item-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.order-item-image {
  width: 50px;
  height: 50px;
  border-radius: 4px;
  flex-shrink: 0;
}

.image-error-small {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  color: #606266;
  font-size: 10px;
}

.order-item-info {
  flex: 1;
  min-width: 0;
}

.order-item-name {
  font-size: 14px;
  color: #303133;
  margin-bottom: 4px;
}

.order-item-detail {
  font-size: 12px;
  color: #909399;
}

.order-item-total {
  font-size: 14px;
  font-weight: bold;
  color: #f56c6c;
  min-width: 60px;
  text-align: right;
}

.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.order-total {
  font-size: 16px;
  color: #606266;
}

.total-price {
  font-size: 20px;
  font-weight: bold;
  color: #f56c6c;
  margin-left: 8px;
}

.order-actions {
  display: flex;
  gap: 8px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .order-list-page {
    padding: 16px;
  }

  .cart-item {
    flex-wrap: wrap;
  }

  .item-image {
    width: 60px;
    height: 60px;
  }

  .order-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .order-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
