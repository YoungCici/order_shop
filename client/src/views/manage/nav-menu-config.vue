<!-- 导航菜单配置（后台侧栏/路由菜单元数据） -->
<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search } from '@element-plus/icons-vue';
import navMenuConfigApi from '@/api/navMenuConfig.js';

function notifyNavHeaderRefresh() {
  globalThis.dispatchEvent(new CustomEvent('app:nav-menu-config-updated'));
}

const list = ref([]);
const allMenus = ref([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const searchKeyword = ref('');

const dialogVisible = ref(false);
const dialogTitle = ref('添加菜单');
const isEdit = ref(false);

const formData = reactive({
  id: null,
  title: '',
  path: '',
  icon: '',
  parentId: '',
  sort: 0,
  status: true,
  remark: '',
});

const formRef = ref(null);

const formRules = {
  title: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  path: [{ required: true, message: '请输入前端路由路径', trigger: 'blur' }],
};

const parentOptions = computed(() => {
  const exclude = formData.id ? String(formData.id) : '';
  return allMenus.value.filter((m) => {
    const mid = m._id != null ? String(m._id) : m.id != null ? String(m.id) : '';
    return mid && (!exclude || mid !== exclude);
  });
});

const parentLabel = (row) => {
  const p = row.parentId;
  if (!p) return '—';
  if (typeof p === 'object' && p.title) return p.title;
  return '—';
};

const fetchList = async () => {
  try {
    loading.value = true;
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    };
    if (searchKeyword.value) params.keyword = searchKeyword.value;
    const res = await navMenuConfigApi.getList(params);
    if (res.success) {
      list.value = res.data.list;
      total.value = res.data.total;
    } else {
      ElMessage.error(res.message || '获取列表失败');
    }
  } catch (error) {
    console.error(error);
    ElMessage.error(error.message || '获取列表失败');
  } finally {
    loading.value = false;
  }
};

const fetchAllForSelect = async () => {
  try {
    const res = await navMenuConfigApi.getAll();
    if (res.success) {
      allMenus.value = res.data || [];
    }
  } catch (e) {
    console.error(e);
  }
};

const handleAdd = () => {
  isEdit.value = false;
  dialogTitle.value = '添加菜单';
  resetForm();
  dialogVisible.value = true;
};

const handleEdit = (row) => {
  isEdit.value = true;
  dialogTitle.value = '编辑菜单';
  const pid = row.parentId;
  let parentVal = '';
  if (pid && typeof pid === 'object' && pid._id) parentVal = String(pid._id);
  else if (pid) parentVal = String(pid);
  Object.assign(formData, {
    id: row._id || row.id,
    title: row.title,
    path: row.path,
    icon: row.icon || '',
    parentId: parentVal,
    sort: row.sort ?? 0,
    status: row.status !== false,
    remark: row.remark || '',
  });
  dialogVisible.value = true;
};

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定删除菜单「${row.title}」吗？`,
      '提示',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    );
    const res = await navMenuConfigApi.remove(row._id || row.id);
    if (res.success) {
      ElMessage.success('删除成功');
      notifyNavHeaderRefresh();
      await fetchList();
      await fetchAllForSelect();
    } else {
      ElMessage.error(res.message || '删除失败');
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败');
    }
  }
};

const resetForm = () => {
  Object.assign(formData, {
    id: null,
    title: '',
    path: '',
    icon: '',
    parentId: '',
    sort: 0,
    status: true,
    remark: '',
  });
  formRef.value?.resetFields();
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    const payload = {
      title: formData.title,
      path: formData.path,
      icon: formData.icon || '',
      sort: Number(formData.sort) || 0,
      status: formData.status,
      remark: formData.remark || '',
    };
    if (formData.parentId) {
      payload.parentId = formData.parentId;
    } else {
      payload.parentId = null;
    }

    let res;
    if (isEdit.value) {
      res = await navMenuConfigApi.update(formData.id, payload);
    } else {
      res = await navMenuConfigApi.create(payload);
    }
    if (res.success) {
      ElMessage.success(isEdit.value ? '保存成功' : '创建成功');
      notifyNavHeaderRefresh();
      dialogVisible.value = false;
      resetForm();
      await fetchList();
      await fetchAllForSelect();
    } else {
      ElMessage.error(res.message || '操作失败');
    }
  } catch (error) {
    if (error !== false) {
      console.error(error);
      ElMessage.error(error.message || '操作失败');
    }
  }
};

let searchTimer = null;
const handleSearch = () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    page.value = 1;
    fetchList();
  }, 400);
};

onMounted(() => {
  fetchList();
  fetchAllForSelect();
});
</script>

<template>
  <div class="nav-menu-config-page">
    <div class="page-header">
      <h2 class="page-title">配置菜单管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        <span>新增</span>
      </el-button>
    </div>

    <div class="page-content">
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索名称、路径、备注"
          clearable
          style="width: 320px"
          @input="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <el-table :data="list" border stripe style="width: 100%" v-loading="loading">
        <el-table-column prop="title" label="菜单名称" min-width="120" />
        <el-table-column prop="path" label="路由路径" min-width="160" show-overflow-tooltip />
        <el-table-column prop="icon" label="图标" width="100" show-overflow-tooltip />
        <el-table-column label="上级菜单" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ parentLabel(row) }}
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'info'">
              {{ row.status ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
        <el-table-column label="操作" width="160" fixed="right" align="center">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchList"
          @current-change="fetchList"
        />
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="560px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="96px">
        <el-form-item label="菜单名称" prop="title">
          <el-input v-model="formData.title" placeholder="展示名称" clearable />
        </el-form-item>
        <el-form-item label="路由路径" prop="path">
          <el-input v-model="formData.path" placeholder="如 /manage/menu" clearable />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="formData.icon" placeholder="Element Plus 图标名，可选" clearable />
        </el-form-item>
        <el-form-item label="上级菜单">
          <el-select
            v-model="formData.parentId"
            clearable
            placeholder="无（顶级）"
            style="width: 100%"
          >
            <el-option
              v-for="item in parentOptions"
              :key="String(item._id)"
              :label="`${item.title} (${item.path})`"
              :value="String(item._id)"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="formData.sort" :min="0" :max="99999" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="formData.status" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="formData.remark" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.nav-menu-config-page {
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
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
}

.page-title {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.page-content {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
}

.search-bar {
  margin-bottom: 16px;
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
