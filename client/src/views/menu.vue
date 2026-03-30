<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage, ElDrawer } from 'element-plus';
import { Search, Picture, ShoppingCart, Delete } from '@element-plus/icons-vue';
import menuApi from '@/api/menu.js';
import { useOrderStore } from '@/store/order.js';

const router = useRouter();
const route = useRoute();
const orderStore = useOrderStore();

// 菜单列表数据
const menuList = ref([]);
const loading = ref(false);
const searchKeyword = ref('');
const selectedCategory = ref('');

// 分类选项
const categories = ref([
  { label: '全部', value: '' },
  { label: '汤类', value: 'soup' },
  { label: '主食', value: 'staple' },
  { label: '甜品', value: 'dessert' },
  { label: '面食', value: 'noodles' },
  { label: '小吃', value: 'snacks' },
  { label: '酒水', value: 'drinks' }
]);

// 辣度选项
const spicinessOptions = ref([
  { label: '不辣', value: 0, color: '#67C23A' },
  { label: '微辣', value: 1, color: '#E6A23C' },
  { label: '中辣', value: 2, color: '#F56C6C' },
  { label: '重辣', value: 3, color: '#F56C6C' },
  { label: '特辣', value: 4, color: '#F56C6C' }
]);

// 获取分类标签
const getCategoryLabel = (value) => {
  const category = categories.value.find(cat => cat.value === value);
  return category ? category.label : value;
};

// 获取辣度标签
const getSpicinessLabel = (value) => {
  const option = spicinessOptions.value.find(opt => opt.value === value);
  return option ? option.label : '未知';
};

// 获取辣度颜色
const getSpicinessColor = (value) => {
  const option = spicinessOptions.value.find(opt => opt.value === value);
  return option ? option.color : '#909399';
};

// 获取图片URL
const getImageUrl = (image) => {
  if (!image) return '';
  // 如果是完整URL，直接返回
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }
  // 如果是相对路径，拼接服务器地址
  if (image.startsWith('/uploads/')) {
    return `http://localhost:3000${image}`;
  }
  // 如果只是文件名，拼接路径
  return `http://localhost:3000/uploads/${image}`;
};

// 获取菜单列表
const fetchMenuList = async () => {
  try {
    loading.value = true;
    const params = {
      page: 1,
      pageSize: 100, // 获取所有菜单
      status: true, // 只获取启用的菜单
    };
    
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value;
    }
    
    if (selectedCategory.value) {
      params.category = selectedCategory.value;
    }
    
    const response = await menuApi.getMenuList(params);
    if (response.success) {
      menuList.value = response.data.list || [];
    } else {
      ElMessage.error(response.message || '获取菜单列表失败');
    }
  } catch (error) {
    console.error('获取菜单列表失败:', error);
    ElMessage.error(error.message || '获取菜单列表失败');
  } finally {
    loading.value = false;
  }
};

// 搜索处理（防抖）
let searchTimer = null;
const handleSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    fetchMenuList();
  }, 500);
};

// 分类筛选
const handleCategoryChange = () => {
  fetchMenuList();
};

// 获取商品在购物车中的数量（只统计新加入的商品，不包括原订单商品）
const getCartQuantity = (itemId) => {
  const cartItem = orderStore.getNewAddedItems.find(item => item.id === itemId);
  return cartItem ? cartItem.quantity : 0;
};

// 检查商品是否在购物车中（只检查新加入的商品，不包括原订单商品）
const isInCart = (itemId) => {
  return orderStore.getNewAddedItems.some(item => item.id === itemId);
};

// 切换商品选中状态
const toggleItemSelect = (item) => {
  if (isInCart(item._id || item.id)) {
    orderStore.toggleSelect(item._id || item.id);
  } else {
    orderStore.addToCart(item);
  }
};

// 增加商品数量
const increaseQuantity = (item, event) => {
  event?.stopPropagation();
  if (isInCart(item._id || item.id)) {
    const currentQty = getCartQuantity(item._id || item.id);
    orderStore.updateQuantity(item._id || item.id, currentQty + 1);
  } else {
    orderStore.addToCart(item);
  }
};

// 减少商品数量
const decreaseQuantity = (item, event) => {
  event?.stopPropagation();
  const itemId = item._id || item.id;
  const currentQty = getCartQuantity(itemId);
  if (currentQty > 1) {
    orderStore.updateQuantity(itemId, currentQty - 1);
  } else {
    orderStore.removeFromCart(itemId);
  }
};

// 检查商品是否被选中（只检查新加入的商品，不包括原订单商品）
const isSelected = (itemId) => {
  const cartItem = orderStore.getNewAddedItems.find(item => item.id === itemId);
  return cartItem ? cartItem.selected : false;
};

// 购物车抽屉显示状态
const cartDrawerVisible = ref(false);

// 跳转到订单列表
const goToOrderList = () => {
  router.push('/order/list');
};

// 打开购物车抽屉
const openCartDrawer = () => {
  cartDrawerVisible.value = true;
};

// 关闭购物车抽屉
const closeCartDrawer = () => {
  cartDrawerVisible.value = false;
};

// 购物车商品总数
const cartTotalQuantity = computed(() => orderStore.totalQuantity);

// 获取购物车图片URL（复用getImageUrl函数）
const getImageUrlForCart = getImageUrl;

// 更新购物车商品数量
const updateCartQuantity = (itemId, quantity) => {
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

// 计算原订单总价
const originalOrderTotalPrice = computed(() => {
  return orderStore.getOriginalOrderItems.reduce((sum, item) => {
    return sum + (item.price * item.quantity);
  }, 0);
});

// 计算新加入商品总价
const newItemsTotalPrice = computed(() => {
  return orderStore.getNewAddedItems.reduce((sum, item) => {
    return sum + (item.price * item.quantity);
  }, 0);
});

// 计算总价
const totalPrice = computed(() => {
  return originalOrderTotalPrice.value + newItemsTotalPrice.value;
});

// 页面加载时获取数据
onMounted(async () => {
  // 检查是否有继续加菜的订单ID
  const continueOrderId = route.query.continueOrderId;
  if (continueOrderId) {
    // 加载原订单商品到购物车
    const result = await orderStore.continueAddItems(continueOrderId);
    if (result.success) {
      ElMessage.success('已加载原订单商品');
    }
  }
  fetchMenuList();
});
</script>

<template>
  <div class="menu-page">
    <div class="menu-header">
      <h2 class="page-title">菜单列表</h2>
      <p class="page-subtitle">选择您喜欢的菜品</p>
    </div>

    <!-- 搜索和筛选 -->
    <div class="menu-filters">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索菜品名称或描述"
        clearable
        style="width: 300px"
        @input="handleSearch"
        @clear="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      
      <el-select
        v-model="selectedCategory"
        placeholder="选择分类"
        clearable
        style="width: 150px; margin-left: 12px"
        @change="handleCategoryChange"
      >
        <el-option
          v-for="cat in categories"
          :key="cat.value"
          :label="cat.label"
          :value="cat.value"
        />
      </el-select>

      <!-- 购物车按钮 -->
      <el-badge :value="cartTotalQuantity" :hidden="cartTotalQuantity === 0" class="cart-badge">
        <el-button type="primary" :icon="ShoppingCart" @click="openCartDrawer">
          购物车
        </el-button>
      </el-badge>
    </div>
    
    <!-- 菜单列表 -->
    <div v-loading="loading" class="menu-grid">
      <el-card
        v-for="item in menuList"
        :key="item._id || item.id"
        class="menu-card"
        :class="{ 'selected': isSelected(item._id || item.id) }"
        shadow="hover"
      >
        <div class="card-body">
          <!-- 选中复选框 -->
          <div class="card-checkbox">
            <el-checkbox
              :model-value="isSelected(item._id || item.id)"
              @change="toggleItemSelect(item)"
              @click.stop
            />
          </div>

          <!-- 菜品图片 -->
          <div class="image-wrapper" @click.stop>
            <el-image
              v-if="item.image || (item.images && item.images.length > 0)"
              :src="getImageUrl(item.image || item.images[0])"
              :preview-src-list="item.images && item.images.length > 0 ? item.images.map(img => getImageUrl(img)) : [getImageUrl(item.image)]"
              fit="contain"
              class="menu-image"
              lazy
            >
              <template #error>
                <div class="image-slot">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
            <div v-else class="image-placeholder">
              <el-icon><Picture /></el-icon>
            </div>
          </div>

          <!-- 菜品信息 -->
          <div class="card-info">
            <div class="card-header">
              <h3 class="card-title">{{ item.name }}</h3>
              <span class="card-price">¥{{ item.price?.toFixed(2) || '0.00' }}</span>
            </div>
            
            <div class="card-tags">
              <el-tag size="small" type="info">{{ getCategoryLabel(item.category) }}</el-tag>
              <el-tag
                v-if="item.spiciness > 0"
                size="small"
                :color="getSpicinessColor(item.spiciness)"
                effect="dark"
              >
                {{ getSpicinessLabel(item.spiciness) }}
              </el-tag>
            </div>
            
            <p v-if="item.description" class="card-description">{{ item.description }}</p>

            <!-- 数量控制 -->
            <div class="card-actions" @click.stop>
              <el-button
                v-if="!isInCart(item._id || item.id)"
                type="primary"
                size="small"
                @click="toggleItemSelect(item)"
              >
                加入购物车
              </el-button>
              <div v-else class="quantity-control">
                <el-button
                  size="small"
                  :disabled="getCartQuantity(item._id || item.id) <= 0"
                  @click="decreaseQuantity(item, $event)"
                >
                  -
                </el-button>
                <span class="quantity-text">{{ getCartQuantity(item._id || item.id) }}</span>
                <el-button
                  size="small"
                  @click="increaseQuantity(item, $event)"
                >
                  +
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 空状态 -->
      <div v-if="!loading && menuList.length === 0" class="empty-state">
        <el-empty description="暂无菜单数据" />
      </div>
    </div>

    <!-- 购物车抽屉 -->
    <el-drawer
      v-model="cartDrawerVisible"
      title="购物车"
      :size="400"
      direction="rtl"
    >
      <div class="cart-drawer-content">
        <!-- 原订单商品（继续加菜时显示） -->
        <div v-if="orderStore.continueOrderId && orderStore.getOriginalOrderItems.length > 0" class="cart-section">
          <div class="section-header">
            <h3 class="section-title">原订单商品</h3>
            <el-tag type="info" size="small">订单号: {{ orderStore.continueOrderId }}</el-tag>
          </div>
          <div class="cart-items-list">
            <div
              v-for="item in orderStore.getOriginalOrderItems"
              :key="item.menuId"
              class="cart-item original-item"
            >
              <el-image
                :src="getImageUrlForCart(item.image)"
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
                <div class="item-price">¥{{ item.price.toFixed(2) }} × {{ item.quantity }}</div>
              </div>
              <div class="item-subtotal">
                ¥{{ (item.price * item.quantity).toFixed(2) }}
              </div>
            </div>
          </div>
          <div class="section-total">
            <span>原订单小计：</span>
            <span class="total-price">¥{{ originalOrderTotalPrice.toFixed(2) }}</span>
          </div>
        </div>

        <!-- 新加入的商品 -->
        <div class="cart-section">
          <div class="section-header">
            <h3 class="section-title">
              {{ orderStore.continueOrderId ? '新加入商品' : '购物车商品' }}
            </h3>
          </div>
          <div v-if="orderStore.getNewAddedItems.length === 0 && (!orderStore.continueOrderId || orderStore.cartItems.length === 0)" class="empty-cart">
            <el-empty description="购物车是空的" :image-size="100" />
          </div>
          <div v-else class="cart-items-list">
            <div
              v-for="item in orderStore.getNewAddedItems"
              :key="item.id"
              class="cart-item"
            >
              <el-checkbox
                :model-value="item.selected"
                @update:model-value="orderStore.toggleSelect(item.id)"
              />
              <el-image
                :src="getImageUrlForCart(item.image)"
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
                  @click="updateCartQuantity(item.id, item.quantity - 1)"
                >
                  -
                </el-button>
                <span class="quantity-text">{{ item.quantity }}</span>
                <el-button
                  size="small"
                  @click="updateCartQuantity(item.id, item.quantity + 1)"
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

        <!-- 总计和操作按钮 -->
        <div class="cart-footer">
          <div class="cart-total">
            <span class="total-label">总计：</span>
            <span class="total-price">¥{{ totalPrice.toFixed(2) }}</span>
          </div>
          <div class="cart-actions">
            <el-button @click="closeCartDrawer">继续购物</el-button>
            <el-button
              type="primary"
              :disabled="orderStore.getSelectedItems.length === 0"
              @click="goToOrderList"
            >
              去结算 ({{ orderStore.getSelectedItems.length }})
            </el-button>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>


<style scoped>
.menu-page {
  padding: 24px;
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.menu-header {
  text-align: center;
  margin-bottom: 32px;
}

.page-title {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
  margin: 0 0 8px 0;
}

.page-subtitle {
  font-size: 16px;
  color: #606266;
  margin: 0;
}

.menu-filters {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 12px;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.menu-card {
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}

.menu-card.selected {
  border: 2px solid #409eff;
}

.menu-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.card-checkbox {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 10;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 4px;
  padding: 4px;
}

.card-body {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.image-wrapper {
  width: 100%;
  height: 200px;
  overflow: hidden;
  background: #f5f7fa;
  position: relative;
}

.menu-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  color: #606266;
  font-size: 48px;
}

.image-slot {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  background: #f5f7fa;
  color: #606266;
}

.card-info {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.card-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin: 0;
  flex: 1;
  text-align: left;
}

.card-price {
  font-size: 20px;
  font-weight: bold;
  color: #f56c6c;
  margin-left: 12px;
  white-space: nowrap;
}

.card-tags {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.card-description {
  font-size: 14px;
  color: #606266;
  margin: 0 0 12px 0;
  line-height: 1.6;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-actions {
  margin-top: auto;
  display: flex;
  justify-content: center;
  padding-top: 12px;
}

.quantity-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.quantity-text {
  min-width: 30px;
  text-align: center;
  font-weight: bold;
  color: #303133;
}

.cart-badge {
  margin-left: 12px;
}

.empty-state {
  grid-column: 1 / -1;
  padding: 60px 20px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .menu-page {
    padding: 16px;
  }
  
  .menu-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 16px;
  }
  
  .image-wrapper {
    height: 150px;
  }
  
  .card-info {
    padding: 12px;
  }
  
  .card-title {
    font-size: 16px;
  }
  
  .card-price {
    font-size: 18px;
  }
  
  .card-description {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .menu-grid {
    grid-template-columns: 1fr;
  }
  
  .menu-filters {
    flex-direction: column;
    width: 100%;
  }
  
  .menu-filters .el-input,
  .menu-filters .el-select {
    width: 100%;
    margin-left: 0;
  }
}

/* 购物车抽屉样式 */
.cart-drawer-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.cart-section {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 16px;
}

.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.cart-items-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  transition: all 0.3s;
}

.cart-item.original-item {
  background: #f0f9ff;
  border-color: #b3d8ff;
}

.cart-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.item-image {
  width: 60px;
  height: 60px;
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
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.item-price {
  font-size: 12px;
  color: #909399;
}

.item-quantity {
  display: flex;
  align-items: center;
  gap: 8px;
}

.item-quantity-readonly {
  font-size: 14px;
  color: #606266;
  min-width: 50px;
  text-align: center;
}

.item-subtotal {
  font-size: 14px;
  font-weight: bold;
  color: #f56c6c;
  min-width: 70px;
  text-align: right;
}

.section-total {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
  margin-top: 12px;
  font-size: 14px;
  color: #606266;
}

.empty-cart {
  padding: 40px 20px;
  text-align: center;
}

.cart-footer {
  padding-top: 16px;
  border-top: 2px solid #ebeef5;
  background: #fff;
  position: sticky;
  bottom: 0;
}

.cart-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding: 12px 0;
}

.total-label {
  font-size: 16px;
  color: #303133;
  font-weight: 500;
}

.total-price {
  font-size: 24px;
  font-weight: bold;
  color: #f56c6c;
}

.cart-actions {
  display: flex;
  gap: 12px;
}

.cart-actions .el-button {
  flex: 1;
}
</style>