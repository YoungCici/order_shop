<script setup>
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft } from '@element-plus/icons-vue';
import { useOrderStore } from '@/store/order.js';
import { useUserStore } from '@/store/user.js';

const router = useRouter();
const route = useRoute();
const orderStore = useOrderStore();
const userStore = useUserStore();

const order = ref(null);
const loading = ref(false);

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
    pending: { label: '待处理', type: 'warning', color: '#E6A23C' },
    confirmed: { label: '已确认', type: 'success', color: '#67C23A' },
    cancelled: { label: '已取消', type: 'info', color: '#909399' },
    completed: { label: '已完成', type: 'success', color: '#67C23A' },
  };
  return statusMap[status] || { label: '未知', type: 'info', color: '#909399' };
};

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};

// 返回订单列表 / 维护页
const goBack = () => {
  if (route.query.from === 'manage') {
    router.push('/manage/order-list');
    return;
  }
  router.push('/order/list');
};

// 加载订单详情
onMounted(async () => {
  const orderId = route.query.id;
  if (!orderId) {
    ElMessage.error('缺少订单ID');
    goBack();
    return;
  }

  loading.value = true;
  try {
    if (!userStore.isLoggedIn) {
      const local = orderStore.orderList.find(
        (o) => String(o._id || o.id) === String(orderId)
      );
      if (local) {
        order.value = local;
      } else {
        ElMessage.warning('请先登录后查看订单详情');
        router.push({ path: '/login', query: { redirect: route.fullPath } });
      }
      return;
    }
    const foundOrder = await orderStore.getOrderById(orderId);
    if (foundOrder) {
      order.value = foundOrder;
    } else {
      ElMessage.error('订单不存在');
      goBack();
    }
  } catch (error) {
    console.error('加载订单详情失败:', error);
    ElMessage.error('加载订单详情失败');
    goBack();
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="order-detail-page">
    <div class="page-header">
      <el-button :icon="ArrowLeft" @click="goBack">返回</el-button>
      <h2 class="page-title">订单详情</h2>
    </div>

    <div v-if="order" v-loading="loading" class="page-content">
      <!-- 订单基本信息 -->
      <el-card class="order-info-card" shadow="never">
        <template #header>
          <span class="card-title">订单信息</span>
        </template>

        <div class="info-row">
          <span class="info-label">订单号:</span>
          <span class="info-value">{{ order.orderNumber || order.id }}</span>
        </div>

        <div class="info-row">
          <span class="info-label">订单状态:</span>
          <el-tag :type="getStatusLabel(order.status).type" size="large">
            {{ getStatusLabel(order.status).label }}
          </el-tag>
        </div>

        <div class="info-row">
          <span class="info-label">创建时间:</span>
          <span class="info-value">{{ formatDate(order.createdAt) }}</span>
        </div>

        <div class="info-row">
          <span class="info-label">更新时间:</span>
          <span class="info-value">{{ formatDate(order.updatedAt) }}</span>
        </div>
      </el-card>

      <!-- 订单商品列表 -->
      <el-card class="order-items-card" shadow="never">
        <template #header>
          <span class="card-title">商品清单</span>
        </template>

        <div class="items-list">
          <div
            v-for="(item, index) in order.items"
            :key="index"
            class="detail-item-row"
          >
            <el-image
              :src="getImageUrl(item.image)"
              fit="cover"
              class="detail-item-image"
              lazy
            >
              <template #error>
                <div class="image-error">无图</div>
              </template>
            </el-image>

            <div class="detail-item-info">
              <div class="detail-item-name">{{ item.name }}</div>
              <div class="detail-item-meta">
                <span v-if="item.category">分类: {{ item.category }}</span>
                <span v-if="item.spiciness !== undefined && item.spiciness > 0">
                  辣度: {{ item.spiciness }}
                </span>
              </div>
            </div>

            <div class="detail-item-quantity">
              <span class="quantity-label">数量:</span>
              <span class="quantity-value">{{ item.quantity }}</span>
            </div>

            <div class="detail-item-price">
              <div class="unit-price">单价: ¥{{ item.price.toFixed(2) }}</div>
              <div class="subtotal">小计: ¥{{ (item.price * item.quantity).toFixed(2) }}</div>
            </div>
          </div>
        </div>

        <div class="order-summary">
          <div class="summary-row">
            <span class="summary-label">商品总数:</span>
            <span class="summary-value">
              {{ order.items ? order.items.reduce((sum, item) => sum + (item.quantity || 0), 0) : 0 }} 件
            </span>
          </div>
          <div class="summary-row total-row">
            <span class="summary-label">订单总额:</span>
            <span class="summary-value total-price">¥{{ (order.totalPrice || 0).toFixed(2) }}</span>
          </div>
        </div>
      </el-card>
    </div>

    <div v-else class="loading-state">
      <el-empty description="加载中..." />
    </div>
  </div>
</template>

<style scoped>
.order-detail-page {
  padding: 24px;
  min-height: 100vh;
  background: #f5f7fa;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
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
  max-width: 1000px;
  margin: 0 auto;
}

.order-info-card,
.order-items-card {
  background: #fff;
}

.card-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.info-row {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f7fa;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  width: 120px;
  color: #909399;
  font-size: 14px;
}

.info-value {
  color: #303133;
  font-size: 14px;
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
}

.detail-item-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.detail-item-image {
  width: 100px;
  height: 100px;
  border-radius: 8px;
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

.detail-item-info {
  flex: 1;
  min-width: 0;
}

.detail-item-name {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
}

.detail-item-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #606266;
}

.detail-item-quantity {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 80px;
}

.quantity-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.quantity-value {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.detail-item-price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 120px;
}

.unit-price {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.subtotal {
  font-size: 16px;
  font-weight: bold;
  color: #f56c6c;
}

.order-summary {
  padding-top: 16px;
  border-top: 2px solid #ebeef5;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.summary-label {
  font-size: 14px;
  color: #606266;
}

.summary-value {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.total-row {
  margin-top: 8px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}

.total-row .summary-label {
  font-size: 16px;
  font-weight: bold;
}

.total-price {
  font-size: 24px;
  font-weight: bold;
  color: #f56c6c;
}

.loading-state {
  padding: 60px;
  text-align: center;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .order-detail-page {
    padding: 16px;
  }

  .detail-item-row {
    flex-wrap: wrap;
  }

  .detail-item-image {
    width: 80px;
    height: 80px;
  }

  .detail-item-quantity,
  .detail-item-price {
    width: 100%;
    align-items: flex-start;
    margin-top: 12px;
  }
}
</style>
