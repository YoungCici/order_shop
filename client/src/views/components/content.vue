<script setup>
// 导入图片
import orderIcon from '@/assets/images/order.png';
import carIcon from '@/assets/images/car.png';
import homeIcon from '@/assets/images/home.png';
import { useRouter } from 'vue-router';
import { ref } from 'vue';
const router = useRouter();

// 菜单项配置
const menuItems = ref([
  {
    id: 1,
    title: '去点单',
    icon: orderIcon,
    alt: 'order'
  },
  {
    id: 2,
    title: '我的订单',
    icon: carIcon,
    alt: 'car'
  },
  {
    id: 3,
    title: '我的积分',
    icon: homeIcon,
    alt: 'home'
  }
]);

const handleMenuClick = (item) => {
  router.push(`/menu/${item.id}`);
};
</script>

<template>
  <div class="content-container">
    <el-card
      v-for="item in menuItems"
      :key="item.id"
      class="menu-card"
      shadow="hover"
    >
      <div class="card-content" @click="handleMenuClick(item)">
        <img :src="item.icon" :alt="item.alt" class="card-icon" />
        <span class="card-title">{{ item.title }}</span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.content-container {
  margin-top: 50px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.menu-card {
  width: 480px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.menu-card:not(:first-child) {
  margin-top: 20px;
}

.menu-card:hover {
  transform: translateY(-2px);
}

.card-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.card-icon {
  width: 25px;
  height: 25px;
  object-fit: contain;
}

.card-title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .menu-card {
    width: 100%;
    max-width: 480px;
  }
  
  .content-container {
    padding: 0 16px;
  }
}
</style>