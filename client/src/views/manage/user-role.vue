<!-- 用户角色分配 -->
<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import userApi from '@/api/user.js';
import roleApi from '@/api/role.js';

const userList = ref([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const searchKeyword = ref('');

const allRoles = ref([]);
const assignDialogVisible = ref(false);
const currentUser = ref(null);
const selectedRoles = ref([]);

// 获取用户列表
const fetchUserList = async () => {
  try {
    loading.value = true;
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    };
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value;
    }
    const response = await userApi.getAllUsers(params);
    if (response.success) {
      userList.value = response.data.list;
      total.value = response.data.total;
    } else {
      ElMessage.error(response.message || '获取用户列表失败');
    }
  } catch (error) {
    console.error('获取用户列表失败:', error);
    ElMessage.error(error.message || '获取用户列表失败');
  } finally {
    loading.value = false;
  }
};

// 获取所有角色
const fetchAllRoles = async () => {
  try {
    const response = await roleApi.getAllRoles();
    if (response.success) {
      allRoles.value = response.data;
    }
  } catch (error) {
    console.error('获取角色列表失败:', error);
  }
};

// 打开分配角色对话框
const handleAssign = (row) => {
  currentUser.value = row;
  selectedRoles.value = row.roles?.map(r => r._id || r.id) || [];
  assignDialogVisible.value = true;
};

// 提交角色分配
const handleSubmitAssign = async () => {
  try {
    const response = await userApi.assignUserRoles(
      currentUser.value._id || currentUser.value.id,
      selectedRoles.value
    );
    if (response.success) {
      ElMessage.success('分配角色成功');
      assignDialogVisible.value = false;
      await fetchUserList();
    } else {
      ElMessage.error(response.message || '分配角色失败');
    }
  } catch (error) {
    console.error('分配角色失败:', error);
    ElMessage.error(error.message || '分配角色失败');
  }
};

// 搜索
let searchTimer = null;
const handleSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    page.value = 1;
    fetchUserList();
  }, 500);
};

onMounted(() => {
  fetchUserList();
  fetchAllRoles();
});
</script>

<template>
  <div class="user-role-page">
    <div class="page-header">
      <h2 class="page-title">用户角色分配</h2>
    </div>

    <div class="page-content">
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索用户名或手机号"
          clearable
          style="width: 300px"
          @input="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <el-table :data="userList" border stripe style="width: 100%" v-loading="loading">
        <el-table-column prop="_id" label="ID" width="80" align="center">
          <template #default="{ row }">
            {{ row._id ? row._id.slice(-6) : row.id }}
          </template>
        </el-table-column>

        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="phone" label="手机号" width="150" />

        <el-table-column label="角色" min-width="200">
          <template #default="{ row }">
            <el-tag
              v-for="role in row.roles"
              :key="role._id || role.id"
              size="small"
              type="primary"
              style="margin-right: 8px; margin-bottom: 4px"
            >
              {{ role.name || role.code }}
            </el-tag>
            <span v-if="!row.roles || row.roles.length === 0" style="color: #909399">
              未分配角色
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="150" fixed="right" align="center">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleAssign(row)">
              分配角色
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchUserList"
          @current-change="fetchUserList"
        />
      </div>
    </div>

    <!-- 分配角色对话框 -->
    <el-dialog
      v-model="assignDialogVisible"
      title="分配角色"
      width="500px"
      :close-on-click-modal="false"
    >
      <div v-if="currentUser" style="margin-bottom: 20px">
        <p><strong>用户：</strong>{{ currentUser.username }}</p>
        <p><strong>手机号：</strong>{{ currentUser.phone }}</p>
      </div>

      <el-checkbox-group v-model="selectedRoles" style="width: 100%">
        <el-checkbox
          v-for="role in allRoles"
          :key="role._id || role.id"
          :label="role._id || role.id"
          style="display: block; margin-bottom: 12px"
        >
          <div>
            <div style="font-weight: bold">{{ role.name }}</div>
            <div style="font-size: 12px; color: #909399; margin-top: 4px">
              {{ role.code }} - {{ role.description || '无描述' }}
            </div>
          </div>
        </el-checkbox>
      </el-checkbox-group>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="assignDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmitAssign">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.user-role-page {
  padding: 24px;
  background: #f5f7fa;
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.page-title {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.page-content {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.search-bar {
  margin-bottom: 20px;
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
