<script setup>
import { useRouter } from 'vue-router';

const router = useRouter();

const items = [
  { title: '订单维护', desc: '查询、取消、批量删除（管理员）', path: '/manage/order-list' },
  { title: '商品管理', desc: '菜品上架与维护', path: '/manage/menu' },
  { title: '用户管理', desc: '用户列表', path: '/manage/users' },
  { title: '用户角色', desc: '分配角色', path: '/manage/user-role' },
  { title: '权限管理', desc: '权限点维护', path: '/manage/permission' },
  { title: '角色管理', desc: '角色维护', path: '/manage/role' },
  { title: '数据字典', desc: '字典项维护', path: '/manage/dict' },
  { title: '导航菜单配置', desc: '顶栏动态菜单', path: '/manage/nav-menu-config' },
];

const go = (path) => router.push(path);
</script>

<template>
  <div class="dashboard">
    <h1 class="title">后台维护</h1>
    <p class="desc">以下为点餐相关数据维护入口，仅管理员可访问。</p>
    <div class="grid">
      <el-card
        v-for="item in items"
        :key="item.path"
        class="card"
        shadow="hover"
        @click="go(item.path)"
      >
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  padding: 24px;
  max-width: 960px;
  margin: 0 auto;
}

.title {
  font-size: 24px;
  margin: 0 0 8px;
  color: #303133;
}

.desc {
  color: #909399;
  margin: 0 0 24px;
  font-size: 14px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}

.card {
  cursor: pointer;
}

.card h3 {
  margin: 0 0 8px;
  font-size: 16px;
}

.card p {
  margin: 0;
  font-size: 13px;
  color: #909399;
}
</style>
