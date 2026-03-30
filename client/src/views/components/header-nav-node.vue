<script setup>
import { computed } from 'vue';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
import HeaderNavNode from './header-nav-node.vue';

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const iconComp = computed(() => {
  const name = props.item.icon;
  if (!name || !ElementPlusIconsVue[name]) return null;
  return ElementPlusIconsVue[name];
});

const subIndex = computed(() => `sub-${String(props.item._id)}`);
</script>

<template>
  <el-sub-menu
    v-if="item.children && item.children.length"
    :index="subIndex"
  >
    <template #title>
      <span class="nav-entry-title">
        <el-icon v-if="iconComp" class="nav-entry-icon">
          <component :is="iconComp" />
        </el-icon>
        {{ item.title }}
      </span>
    </template>
    <HeaderNavNode
      v-for="child in item.children"
      :key="String(child._id)"
      :item="child"
    />
  </el-sub-menu>
  <el-menu-item v-else-if="item.path" :index="item.path">
    <el-icon v-if="iconComp" class="nav-entry-icon">
      <component :is="iconComp" />
    </el-icon>
    <span>{{ item.title }}</span>
  </el-menu-item>
</template>

<style scoped>
.nav-entry-title {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.nav-entry-icon {
  font-size: 16px;
}
</style>
