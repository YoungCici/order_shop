<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import userApi from '@/api/user.js';

const router = useRouter();
const list = ref([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');

const fetchList = async () => {
  try {
    loading.value = true;
    const res = await userApi.getAllUsers({
      page: page.value,
      pageSize: pageSize.value,
      ...(keyword.value ? { keyword: keyword.value } : {}),
    });
    if (res.success) {
      list.value = res.data.list;
      total.value = res.data.total;
    } else {
      ElMessage.error(res.message || '加载失败');
    }
  } catch (e) {
    ElMessage.error(e.message || '加载失败');
  } finally {
    loading.value = false;
  }
};

const goRoles = (row) => {
  router.push({ path: '/manage/user-role', query: { userId: row._id } });
};

onMounted(fetchList);
</script>

<template>
  <div class="page">
    <div class="head">
      <h2>用户管理</h2>
      <el-input
        v-model="keyword"
        placeholder="搜索用户名/手机号"
        clearable
        style="width: 240px"
        @clear="fetchList"
        @keyup.enter="fetchList"
      />
      <el-button type="primary" @click="() => { page = 1; fetchList(); }">搜索</el-button>
    </div>
    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="username" label="用户名" min-width="100" />
      <el-table-column prop="phone" label="手机号" width="120" />
      <el-table-column label="角色" min-width="160">
        <template #default="{ row }">
          <template v-if="row.roles?.length">
            <el-tag v-for="r in row.roles" :key="r._id || r.code" size="small" style="margin-right: 4px">
              {{ r.name || r.code }}
            </el-tag>
          </template>
          <span v-else class="muted">未分配</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="goRoles(row)">分配角色</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-model:current-page="page"
      v-model:page-size="pageSize"
      class="pager"
      :total="total"
      layout="total, prev, pager, next"
      @current-change="fetchList"
      @size-change="fetchList"
    />
  </div>
</template>

<style scoped>
.page {
  padding: 24px;
}
.head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.head h2 {
  margin: 0;
  flex: 1;
  font-size: 20px;
}
.pager {
  margin-top: 16px;
  justify-content: flex-end;
}
.muted {
  color: #909399;
}
</style>
