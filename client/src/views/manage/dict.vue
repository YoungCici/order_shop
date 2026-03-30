<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import dictApi from '@/api/dict.js';

const list = ref([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const categoryFilter = ref('');

const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref(null);
const formData = reactive({
  id: null,
  category: '',
  code: '',
  label: '',
  value: '',
  sort: 0,
  status: true,
  remark: '',
});

const rules = {
  category: [{ required: true, message: '必填', trigger: 'blur' }],
  code: [{ required: true, message: '必填', trigger: 'blur' }],
  label: [{ required: true, message: '必填', trigger: 'blur' }],
};

const fetchList = async () => {
  try {
    loading.value = true;
    const res = await dictApi.getList({
      page: page.value,
      pageSize: pageSize.value,
      ...(categoryFilter.value ? { category: categoryFilter.value } : {}),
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

const openAdd = () => {
  isEdit.value = false;
  Object.assign(formData, {
    id: null,
    category: categoryFilter.value || '',
    code: '',
    label: '',
    value: '',
    sort: 0,
    status: true,
    remark: '',
  });
  dialogVisible.value = true;
};

const openEdit = (row) => {
  isEdit.value = true;
  Object.assign(formData, {
    id: row._id,
    category: row.category,
    code: row.code,
    label: row.label,
    value: row.value || '',
    sort: row.sort ?? 0,
    status: row.status !== false,
    remark: row.remark || '',
  });
  dialogVisible.value = true;
};

const save = async () => {
  try {
    await formRef.value?.validate();
    const payload = {
      category: formData.category,
      code: formData.code,
      label: formData.label,
      value: formData.value,
      sort: Number(formData.sort) || 0,
      status: formData.status,
      remark: formData.remark,
    };
    let res;
    if (isEdit.value) {
      res = await dictApi.update(formData.id, payload);
    } else {
      res = await dictApi.create(payload);
    }
    if (res.success) {
      ElMessage.success('已保存');
      dialogVisible.value = false;
      fetchList();
    } else {
      ElMessage.error(res.message || '失败');
    }
  } catch {
    /* validate */
  }
};

const remove = async (row) => {
  try {
    await ElMessageBox.confirm(`删除「${row.label}」？`, '确认');
    const res = await dictApi.remove(row._id);
    if (res.success) {
      ElMessage.success('已删除');
      fetchList();
    } else {
      ElMessage.error(res.message || '失败');
    }
  } catch {
    /* cancel */
  }
};

onMounted(fetchList);
</script>

<template>
  <div class="page">
    <div class="head">
      <h2>数据字典</h2>
      <el-input v-model="categoryFilter" placeholder="分类筛选" clearable style="width: 160px" @clear="fetchList" />
      <el-button @click="() => { page = 1; fetchList(); }">筛选</el-button>
      <el-button type="primary" @click="openAdd">
        <el-icon><Plus /></el-icon>
        新建
      </el-button>
    </div>
    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="category" label="分类" width="120" />
      <el-table-column prop="code" label="编码" width="120" />
      <el-table-column prop="label" label="标签" min-width="120" />
      <el-table-column prop="value" label="取值" min-width="120" show-overflow-tooltip />
      <el-table-column prop="sort" label="排序" width="80" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status ? 'success' : 'info'">{{ row.status ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openEdit(row)">编辑</el-button>
          <el-button type="danger" link size="small" @click="remove(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑' : '新建'" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="88px">
        <el-form-item label="分类" prop="category">
          <el-input v-model="formData.category" placeholder="如 order_status" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="formData.code" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="标签" prop="label">
          <el-input v-model="formData.label" />
        </el-form-item>
        <el-form-item label="取值">
          <el-input v-model="formData.value" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="formData.sort" :min="0" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="formData.status" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="formData.remark" type="textarea" rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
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
  flex-wrap: wrap;
}
.head h2 {
  margin: 0;
  flex: 1;
  min-width: 120px;
  font-size: 20px;
}
.pager {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
