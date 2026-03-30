<script setup>
import Header from './components/header.vue';
</script>

<template>
  <div class="layout">
    <Header />
    <main class="layout-main">
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
}

.layout-main {
  /* 与 header.vue 内水平菜单高度一致，避免内容被固定栏遮挡 */
  padding-top: 60px;
  box-sizing: border-box;
}
</style>