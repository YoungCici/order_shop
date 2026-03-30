<!-- 菜单管理 -->
<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search, Delete, Picture } from '@element-plus/icons-vue';
import menuApi from '@/api/menu.js';
import uploadApi from '@/api/upload.js';

// 分类选项
const categories = ref([
  { label: '汤类', value: 'soup' },
  { label: '主食', value: 'staple' },
  { label: '甜品', value: 'dessert' },
  {
    label: '面食', value: 'noodles'
  },
  {
    label: '小吃', value: 'snacks'
  },
  {
    label: '甜品', value: 'dessert'
  },
  {
    label: '酒水', value: 'drinks'
  }
]);

// 辣度选项
const spicinessOptions = ref([
  { label: '不辣', value: 0, color: '#67C23A' },
  { label: '微辣', value: 1, color: '#E6A23C' },
  { label: '中辣', value: 2, color: '#F56C6C' },
  { label: '重辣', value: 3, color: '#F56C6C' },
  { label: '特辣', value: 4, color: '#F56C6C' }
]);

// 菜单列表数据
const menuList = ref([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

// 表格列配置
const tableColumns = [
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'name', label: '菜品名称', minWidth: 120 },
  { prop: 'category', label: '分类', width: 100 },
  { prop: 'price', label: '价格', width: 100 },
  { prop: 'spiciness', label: '辣度', width: 100 },
  { prop: 'description', label: '描述', minWidth: 150 },
  { prop: 'status', label: '状态', width: 100 },
  { prop: 'actions', label: '操作', width: 180, fixed: 'right' }
];

// 对话框显示状态
const dialogVisible = ref(false);
const dialogTitle = ref('添加菜单');
const isEdit = ref(false);

// 表单数据
const formData = reactive({
  id: null,
  name: '',
  category: '',
  price: 0,
  spiciness: 0,
  description: '',
  image: '',
  images: [],
  imageUrl: '', // 图片预览URL
  status: true
});

// 图片上传相关
const imageUploading = ref(false);
const imageFileList = ref([]); // el-upload 显示使用

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入菜品名称', trigger: 'blur' }
  ],
  category: [
    { required: true, message: '请选择分类', trigger: 'change' }
  ],
  price: [
    { required: true, message: '请输入价格', trigger: 'blur' },
    { type: 'number', min: 0, message: '价格必须大于0', trigger: 'blur' }
  ],
  spiciness: [
    { required: true, message: '请选择辣度', trigger: 'change' }
  ]
};

// 表单引用
const formRef = ref(null);

// 获取分类标签
const getCategoryLabel = (value) => {
  const category = categories.value.find(cat => cat.value === value);
  return category ? category.label : value;
};

// 获取辣度标签
const getSpicinessLabel = (value) => {
  const option = spicinessOptions.value.find(opt => opt.value === value);
  return option ? option.label : '未知';
};

// 获取辣度颜色
const getSpicinessColor = (value) => {
  const option = spicinessOptions.value.find(opt => opt.value === value);
  return option ? option.color : '#909399';
};

// 打开添加对话框
const handleAdd = () => {
  isEdit.value = false;
  dialogTitle.value = '添加菜单';
  resetForm();
  dialogVisible.value = true;
};

// 打开编辑对话框
const handleEdit = (row) => {
  isEdit.value = true;
  dialogTitle.value = '编辑菜单';
  let images = [];
  if (Array.isArray(row.images)) {
    images = row.images.filter(Boolean);
  } else if (row.image) {
    images = [row.image];
  }
  Object.assign(formData, {
    id: row._id || row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    spiciness: row.spiciness,
    description: row.description || '',
    image: images[0] || row.image || '',
    images,
    imageUrl: getImageUrl(images[0] || row.image),
    status: row.status
  });
  // 设置图片列表
  imageFileList.value = images.map((img, idx) => ({
    name: `image-${idx}`,
    url: getImageUrl(img)
  }));
  dialogVisible.value = true;
};

// 获取菜单列表
const fetchMenuList = async () => {
  try {
    loading.value = true;
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    };
    
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value;
    }
    
    const response = await menuApi.getMenuList(params);
    if (response.success) {
      menuList.value = response.data.list;
      total.value = response.data.total;
    } else {
      ElMessage.error(response.message || '获取菜单列表失败');
    }
  } catch (error) {
    console.error('获取菜单列表失败:', error);
    ElMessage.error(error.message || '获取菜单列表失败');
  } finally {
    loading.value = false;
  }
};

// 删除菜单项
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除菜品"${row.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    const response = await menuApi.deleteMenu(row._id || row.id);
    if (response.success) {
      ElMessage.success('删除成功');
      await fetchMenuList(); // 重新获取列表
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
    category: '',
    price: 0,
    spiciness: 0,
    description: '',
    image: '',
    images: [],
    imageUrl: '',
    status: true
  });
  imageFileList.value = [];
  formRef.value?.resetFields();
};

// 获取图片URL
const getImageUrl = (image) => {
  if (!image) return '';
  // 如果是完整URL，直接返回
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }
  // 如果是相对路径（以 /uploads/ 开头），拼接服务器地址
  if (image.startsWith('/uploads/')) {
    return `http://localhost:3000${image}`;
  }
  // 如果只是文件名，拼接路径（确保以 /uploads/ 开头）
  // 处理可能已经包含 uploads 的情况
  if (image.includes('uploads')) {
    const parts = image.split('uploads');
    return `http://localhost:3000/uploads${parts[parts.length - 1]}`;
  }
  return `http://localhost:3000/uploads/${image}`;
};

// 图片上传前处理
const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/');
  const isLt5M = file.size / 1024 / 1024 < 5;

  if (!isImage) {
    ElMessage.error('只能上传图片文件！');
    return false;
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB！');
    return false;
  }
  return true;
};

// 图片上传成功（仅用于显示成功消息，实际处理在 customUpload 中完成）
const handleUploadSuccess = async (response, file) => {
  if (response.success) {
    // 图片已经在 customUpload 中添加到 formData.images，这里只显示成功消息
    ElMessage.success('图片上传成功');
  } else {
    ElMessage.error(response.message || '图片上传失败');
    imageFileList.value = imageFileList.value.filter(item => item.uid !== file.uid);
  }
};

// 图片上传失败
const handleUploadError = (error) => {
  console.error('图片上传失败:', error);
  ElMessage.error(error.message || '图片上传失败');
};

// 自定义上传方法
const customUpload = async (options) => {
  const { file, onSuccess, onError } = options;
  
  try {
    imageUploading.value = true;
    const response = await uploadApi.uploadImage(file);
    
    if (response.success) {
      let filename = '';
      // 保存文件名（只保存文件名，不保存完整路径）
      if (response.data.filename) {
        filename = response.data.filename;
      } else if (response.data.url) {
        // 从URL中提取文件名
        const url = response.data.url;
        if (url.includes('/uploads/')) {
          filename = url.split('/uploads/')[1];
        } else if (url.startsWith('/')) {
          filename = url.split('/').pop();
        } else {
          filename = url;
        }
      }
      // 维护 images 列表（最多5张），避免重复添加
      if (filename && !formData.images.includes(filename)) {
        const newImages = [...formData.images, filename].filter(Boolean).slice(0, 5);
        formData.images = newImages;
        // 如果当前没有封面图，设置第一张为封面
        if (!formData.image) {
          formData.image = filename;
          formData.imageUrl = getImageUrl(filename);
        }
      } else if (filename && formData.images.includes(filename)) {
        // 如果已存在，只更新预览，不重复添加
        ElMessage.warning('该图片已存在');
      } else {
        formData.imageUrl = response.data.url || getImageUrl(response.data.filename);
      }
      onSuccess(response, file);
    } else {
      onError(new Error(response.message || '上传失败'));
    }
  } catch (error) {
    console.error('上传错误:', error);
    onError(error);
  } finally {
    imageUploading.value = false;
  }
};

// 删除图片
const handleRemoveImage = (file) => {
  // 根据 file.url 或 name 找到对应的文件名
  let filename = '';
  if (file?.url) {
    const url = file.url;
    if (url.includes('/uploads/')) {
      filename = url.split('/uploads/')[1] || '';
    } else {
      filename = url.split('/').pop() || '';
    }
  } else if (file?.name) {
    filename = file.name;
  }

  // 从 images 中移除
  formData.images = formData.images.filter(img => img !== filename);

  // 更新封面
  formData.image = formData.images[0] || '';
  formData.imageUrl = formData.image ? getImageUrl(formData.image) : '';

  // 更新上传列表
  if (file?.uid) {
    imageFileList.value = imageFileList.value.filter(item => item.uid !== file.uid);
  } else if (file?.url) {
    imageFileList.value = imageFileList.value.filter(item => item.url !== file.url);
  } else {
    imageFileList.value = [];
  }
};

// 手动输入图片URL
const handleManualImageUrl = (value) => {
  if (value) {
    // 提取文件名
    let filename = value;
    if (value.includes('/uploads/')) {
      filename = value.split('/uploads/')[1] || value;
    } else if (value.startsWith('http')) {
      // 如果是完整URL，提取文件名部分
      const urlParts = value.split('/');
      filename = urlParts[urlParts.length - 1] || value;
    }
    
    // 更新 images 列表，最多5张，避免重复添加
    if (filename && !formData.images.includes(filename)) {
      const filtered = formData.images.filter(img => img !== filename);
      formData.images = [filename, ...filtered].slice(0, 5);
    } else if (filename && formData.images.includes(filename)) {
      // 如果已存在，只更新显示，不重复添加
      ElMessage.warning('该图片已存在');
    }
    
    // 更新封面图和预览
    formData.image = filename;
    formData.imageUrl = getImageUrl(filename);
  } else {
    // 清空输入时，保持 images 列表，只更新封面为第一张
    formData.image = formData.images[0] || '';
    formData.imageUrl = formData.image ? getImageUrl(formData.image) : '';
  }
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    
    const submitData = {
      name: formData.name,
      category: formData.category,
      price: formData.price,
      spiciness: formData.spiciness,
      description: formData.description,
      image: formData.images[0] || formData.image,
      images: formData.images,
      status: formData.status
    };
    
    let response;
    if (isEdit.value) {
      // 编辑
      response = await menuApi.updateMenu(formData.id, submitData);
    } else {
      // 添加
      response = await menuApi.createMenu(submitData);
    }
    
    if (response.success) {
      ElMessage.success(isEdit.value ? '编辑成功' : '添加成功');
      dialogVisible.value = false;
      resetForm();
      await fetchMenuList(); // 重新获取列表
    } else {
      ElMessage.error(response.message || (isEdit.value ? '编辑失败' : '添加失败'));
    }
  } catch (error) {
    console.error('提交失败:', error);
    ElMessage.error(error.message || '操作失败');
  }
};

// 切换状态
const handleToggleStatus = async (row) => {
  try {
    const response = await menuApi.toggleMenuStatus(row._id || row.id);
    if (response.success) {
      row.status = response.data.status;
      ElMessage.success(response.message || (row.status ? '已启用' : '已禁用'));
    } else {
      // 如果失败，恢复原状态
      row.status = !row.status;
      ElMessage.error(response.message || '操作失败');
    }
  } catch (error) {
    // 如果失败，恢复原状态
    row.status = !row.status;
    console.error('切换状态失败:', error);
    ElMessage.error(error.message || '操作失败');
  }
};

// 搜索
const searchKeyword = ref('');

// 搜索处理（防抖）
let searchTimer = null;
const handleSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    page.value = 1; // 重置到第一页
    fetchMenuList();
  }, 500);
};

// 组件挂载时获取数据
onMounted(() => {
  fetchMenuList();
});
</script>

<template>
  <div class="menu-manage-page">
    <div class="page-header">
      <h2 class="page-title">菜单管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        <span>添加菜单</span>
      </el-button>
    </div>

    <div class="page-content">
      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索菜品名称或描述"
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

      <!-- 表格 -->
      <el-table
        :data="menuList"
        border
        stripe
        style="width: 100%"
        v-loading="loading"
      >
        <el-table-column prop="_id" label="ID" width="80" align="center">
          <template #default="{ row }">
            {{ row._id ? row._id.slice(-6) : row.id }}
          </template>
        </el-table-column>

        <el-table-column label="图片" width="100" align="center">
          <template #default="{ row }">
            <el-image
              v-if="(row.images && row.images.length) || row.image"
              :src="getImageUrl(row.images?.[0] || row.image)"
              :preview-src-list="[getImageUrl(row.images?.[0] || row.image)]"
              fit="contain"
              style="width: 60px; height: 60px; border-radius: 4px; cursor: pointer;"
              lazy
            >
              <template #error>
                <div class="image-slot">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
            <span v-else style="color: #909399; font-size: 12px;">无图片</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="name" label="菜品名称" min-width="120" />
        
        <el-table-column prop="category" label="分类" width="100" align="center">
          <template #default="{ row }">
            <el-tag>{{ getCategoryLabel(row.category) }}</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="price" label="价格" width="100" align="right">
          <template #default="{ row }">
            <span class="price-text">¥{{ row.price.toFixed(2) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="spiciness" label="辣度" width="100" align="center">
          <template #default="{ row }">
            <el-tag :color="getSpicinessColor(row.spiciness)" effect="dark">
              {{ getSpicinessLabel(row.spiciness) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="description" label="描述" min-width="150" show-overflow-tooltip />
        
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              @change="handleToggleStatus(row)"
            />
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="handleEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchMenuList"
          @current-change="fetchMenuList"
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
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="菜品名称" prop="name">
          <el-input
            v-model="formData.name"
            placeholder="请输入菜品名称"
            clearable
          />
        </el-form-item>

        <el-form-item label="分类" prop="category">
          <el-select
            v-model="formData.category"
            placeholder="请选择分类"
            style="width: 100%"
          >
            <el-option
              v-for="cat in categories"
              :key="cat.value"
              :label="cat.label"
              :value="cat.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="价格" prop="price">
          <el-input-number
            v-model="formData.price"
            :min="0"
            :precision="2"
            :step="1"
            placeholder="请输入价格"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="辣度" prop="spiciness">
          <el-radio-group v-model="formData.spiciness">
            <el-radio
              v-for="option in spicinessOptions"
              :key="option.value"
              :value="option.value"
              :border="true"
            >
              <span :style="{ color: option.color }">{{ option.label }}</span>
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="描述">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入菜品描述"
          />
        </el-form-item>

        <el-form-item label="菜品图片">
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <!-- 图片上传 -->
            <el-upload
              v-model:file-list="imageFileList"
              :action="''"
              :http-request="customUpload"
              :before-upload="beforeUpload"
              :on-success="handleUploadSuccess"
              :on-error="handleUploadError"
              :on-remove="handleRemoveImage"
              list-type="picture-card"
              :limit="5"
              :disabled="imageUploading || formData.images.length >= 5"
            >
              <el-icon v-if="!imageUploading"><Plus /></el-icon>
              <template #tip>
                <div class="el-upload__tip">
                  支持 jpg/png/gif/webp 格式，大小不超过 5MB，最多5张
                </div>
              </template>
            </el-upload>

            <!-- 图片预览 -->
            <div v-if="formData.imageUrl && !imageFileList.length" class="image-preview">
              <el-image
                :src="formData.imageUrl"
                fit="contain"
                style="width: 100px; height: 100px; border-radius: 4px;"
              />
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="handleRemoveImage({ url: formData.imageUrl })"
                style="margin-top: 8px;"
              >
                删除图片
              </el-button>
            </div>

            <!-- 或输入URL -->
            <el-input
              v-model="formData.image"
              placeholder="或直接输入图片URL（可选）"
              clearable
              @input="handleManualImageUrl"
            >
              <template #prepend>URL</template>
            </el-input>
          </div>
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
.menu-manage-page {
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

.price-text {
  font-weight: bold;
  color: #f56c6c;
  font-size: 16px;
}

.image-preview {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.image-slot {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  background: #f5f7fa;
  color: #606266;
}

:deep(.el-upload--picture-card) {
  width: 100px;
  height: 100px;
  line-height: 100px;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 100px;
  height: 100px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 表格样式优化 */
:deep(.el-table) {
  font-size: 14px;
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  font-weight: 600;
}

:deep(.el-table--border) {
  border: 1px solid #ebeef5;
}

:deep(.el-table--border th) {
  border-right: 1px solid #ebeef5;
}

:deep(.el-table--border td) {
  border-right: 1px solid #ebeef5;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .menu-manage-page {
    padding: 16px;
  }

  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .page-content {
    padding: 16px;
  }

  .search-bar {
    margin-bottom: 16px;
  }

  :deep(.el-table) {
    font-size: 12px;
  }
}
</style>