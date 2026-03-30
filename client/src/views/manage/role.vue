<!-- 角色管理 -->
<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search, Edit, Delete } from '@element-plus/icons-vue';
import roleApi from '@/api/role.js';
import permissionApi from '@/api/permission.js';

const roleList = ref([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const searchKeyword = ref('');

const dialogVisible = ref(false);
const dialogTitle = ref('添加角色');
const isEdit = ref(false);

const formData = reactive({
  id: null,
  name: '',
  code: '',
  description: '',
  permissions: [],
  status: true,
});

const allPermissions = ref([]);
const formRef = ref(null);

const formRules = {
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入角色代码', trigger: 'blur' }],
};

// 获取角色列表
const fetchRoleList = async () => {
  try {
    loading.value = true;
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    };
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value;
    }
    const response = await roleApi.getRoleList(params);
    if (response.success) {
      roleList.value = response.data.list;
      total.value = response.data.total;
    } else {
      ElMessage.error(response.message || '获取角色列表失败');
    }
  } catch (error) {
    console.error('获取角色列表失败:', error);
    ElMessage.error(error.message || '获取角色列表失败');
  } finally {
    loading.value = false;
  }
};

// 获取所有权限
const fetchAllPermissions = async () => {
  try {
    const response = await permissionApi.getAllPermissions();
    if (response.success) {
      allPermissions.value = response.data;
    }
  } catch (error) {
    console.error('获取权限列表失败:', error);
  }
};

// 打开添加对话框
const handleAdd = () => {
  isEdit.value = false;
  dialogTitle.value = '添加角色';
  resetForm();
  dialogVisible.value = true;
};

// 打开编辑对话框
const handleEdit = (row) => {
  isEdit.value = true;
  dialogTitle.value = '编辑角色';
  Object.assign(formData, {
    id: row._id || row.id,
    name: row.name,
    code: row.code,
    description: row.description || '',
    permissions: row.permissions?.map(p => p._id || p.id) || [],
    status: row.status,
  });
  dialogVisible.value = true;
};

// 删除角色
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除角色"${row.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );
    const response = await roleApi.deleteRole(row._id || row.id);
    if (response.success) {
      ElMessage.success('删除成功');
      await fetchRoleList();
    } else {
      ElMessage.error(response.message || '删除失败');
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error);
      ElMessage.error(error.message || '删除失败');
    }
  }
};

// 重置表单
const resetForm = () => {
  Object.assign(formData, {
    id: null,
    name: '',
    code: '',
    description: '',
    permissions: [],
    status: true,
  });
  formRef.value?.resetFields();
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    const submitData = {
      name: formData.name,
      code: formData.code,
      description: formData.description,
      permissions: formData.permissions,
      status: formData.status,
    };
    let response;
    if (isEdit.value) {
      response = await roleApi.updateRole(formData.id, submitData);
    } else {
      response = await roleApi.createRole(submitData);
    }
    if (response.success) {
      ElMessage.success(isEdit.value ? '编辑成功' : '添加成功');
      dialogVisible.value = false;
      resetForm();
      await fetchRoleList();
    } else {
      ElMessage.error(response.message || '操作失败');
    }
  } catch (error) {
    console.error('提交失败:', error);
    ElMessage.error(error.message || '操作失败');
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
    fetchRoleList();
  }, 500);
};

onMounted(() => {
  fetchRoleList();
  fetchAllPermissions();
});
</script>

<template>
  <div class="role-manage-page">
    <div class="page-header">
      <h2 class="page-title">角色管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        <span>添加角色</span>
      </el-button>
    </div>

    <div class="page-content">
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索角色名称、代码或描述"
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

      <el-table :data="roleList" border stripe style="width: 100%" v-loading="loading">
        <el-table-column prop="_id" label="ID" width="80" align="center">
          <template #default="{ row }">
            {{ row._id ? row._id.slice(-6) : row.id }}
          </template>
        </el-table-column>

        <el-table-column prop="name" label="角色名称" min-width="120" />
        <el-table-column prop="code" label="角色代码" width="150" />
        <el-table-column prop="description" label="描述" min-width="150" show-overflow-tooltip />

        <el-table-column label="权限" min-width="200">
          <template #default="{ row }">
            <el-tag
              v-for="permission in row.permissions"
              :key="permission._id || permission.id"
              size="small"
              style="margin-right: 8px; margin-bottom: 4px"
            >
              {{ permission.name || permission.code }}
            </el-tag>
            <span v-if="!row.permissions || row.permissions.length === 0" style="color: #909399">
              无权限
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'">
              {{ row.status ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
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
          @size-change="fetchRoleList"
          @current-change="fetchRoleList"
        />
      </div>
    </div>

    <!-- 添加/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入角色名称" clearable />
        </el-form-item>

        <el-form-item label="角色代码" prop="code">
          <el-input
            v-model="formData.code"
            placeholder="请输入角色代码（大写字母和下划线）"
            clearable
          />
        </el-form-item>

        <el-form-item label="描述">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入角色描述"
          />
        </el-form-item>

        <el-form-item label="权限">
          <el-checkbox-group v-model="formData.permissions" style="width: 100%">
            <el-checkbox
              v-for="permission in allPermissions"
              :key="permission._id || permission.id"
              :label="permission._id || permission.id"
              style="display: block; margin-bottom: 8px"
            >
              {{ permission.name }} ({{ permission.code }})
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="状态">
          <el-switch v-model="formData.status" />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.role-manage-page {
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
