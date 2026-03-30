<script setup>
import { useRouter } from 'vue-router';
import { Food, Setting } from '@element-plus/icons-vue';

const router = useRouter();

const goOrder = () => router.push('/order/menu');
const goLogin = () => router.push('/login');
</script>

<template>
  <div class="home-page">
    <section class="hero">
      <h1>欢迎点餐</h1>
      <p class="sub">
        浏览商品、下单与结算；数据维护请由管理员从右上角进入后台。
      </p>
      <div class="actions">
        <el-button type="primary" size="large" @click="goOrder">
          <el-icon class="btn-icon"><Food /></el-icon>
          开始点餐
        </el-button>
        <el-button size="large" @click="goLogin">
          <el-icon class="btn-icon"><Setting /></el-icon>
          点餐数据维护（管理登录）
        </el-button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-page {
  max-width: 720px;
  margin: 0 auto;
  padding: 48px 24px;
}

.hero h1 {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  margin: 0 0 12px;
}

.sub {
  font-size: 15px;
  color: #606266;
  line-height: 1.6;
  margin: 0 0 28px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.btn-icon {
  margin-right: 6px;
  vertical-align: middle;
}
</style>
