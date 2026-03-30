<script setup>
import { ref, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { ElMessage, ElMessageBox } from 'element-plus';
import orderApi from '@/api/order.js';
import { useUserStore } from '@/store/user.js';

const router = useRouter();
const userStore = useUserStore();
const { isAdmin } = storeToRefs(userStore);

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');
const statusFilter = ref('');

/** 当前页勾选（换页清空） */
const selectedIds = ref([]);

const rowId = (row) => String(row._id || row.id || '');

const isRowSelected = (row) => selectedIds.value.includes(rowId(row));

const toggleRowSelected = (row, checked) => {
  const id = rowId(row);
  if (!id) return;
  if (checked) {
    if (!selectedIds.value.includes(id)) selectedIds.value = [...selectedIds.value, id];
  } else {
    selectedIds.value = selectedIds.value.filter((x) => x !== id);
  }
};

const clearCardSelection = () => {
  selectedIds.value = [];
};

watch(page, clearCardSelection);

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'pending', label: '待处理' },
  { value: 'confirmed', label: '已确认' },
  { value: 'cancelled', label: '已取消' },
  { value: 'completed', label: '已完成' },
];

const getStatusMeta = (s) => {
  const map = {
    pending: { label: '待处理', type: 'warning' },
    confirmed: { label: '已确认', type: 'success' },
    cancelled: { label: '已取消', type: 'info' },
    completed: { label: '已完成', type: 'success' },
  };
  return map[s] || { label: s || '未知', type: 'info' };
};

const formatDate = (v) => {
  if (!v) return '—';
  return new Date(v).toLocaleString('zh-CN');
};

const userLabel = (row) => {
  const u = row.userId;
  if (!u) return '—';
  if (typeof u === 'object') {
    return [u.username, u.phone].filter(Boolean).join(' / ') || '—';
  }
  return String(u);
};

const canCancel = (row) => row.status === 'pending' || row.status === 'confirmed';

const itemsPreview = (row) => {
  const items = row.items;
  if (!items?.length) return '暂无商品明细';
  const parts = items.slice(0, 3).map((it) => `${it.name}×${it.quantity}`);
  const more = items.length > 3 ? ` 等${items.length}项` : '';
  return parts.join('、') + more;
};

const fetchList = async () => {
  try {
    loading.value = true;
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    };
    if (statusFilter.value) params.status = statusFilter.value;
    if (keyword.value.trim()) params.keyword = keyword.value.trim();

    const res = await orderApi.getAllOrders(params);
    if (res.success) {
      list.value = res.data.list || [];
      total.value = res.data.total ?? 0;
    } else {
      ElMessage.error(res.message || '加载失败');
    }
  } catch (e) {
    ElMessage.error(e.message || '加载失败');
  } finally {
    loading.value = false;
  }
};

const resetSearch = () => {
  page.value = 1;
  keyword.value = '';
  statusFilter.value = '';
  clearCardSelection();
  fetchList();
};

const onSearch = () => {
  page.value = 1;
  clearCardSelection();
  fetchList();
};

const goDetail = (row) => {
  const id = row._id || row.id;
  router.push({ path: '/order/detail', query: { id, from: 'manage' } });
};

const handleCancel = async (row) => {
  if (!canCancel(row)) {
    ElMessage.warning('当前状态不可取消');
    return;
  }
  try {
    await ElMessageBox.confirm('确定取消该订单？', '取消订单', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    });
    const id = row._id || row.id;
    const res = await orderApi.cancelOrder(id);
    if (res.success) {
      ElMessage.success(res.message || '已取消');
      fetchList();
    } else {
      ElMessage.error(res.message || '取消失败');
    }
  } catch (err) {
    if (err !== 'cancel') ElMessage.error(err.message || '取消失败');
  }
};

const batchDelete = async () => {
  if (!isAdmin.value) return;
  const ids = [...selectedIds.value];
  if (!ids.length) {
    ElMessage.warning('请先勾选要删除的订单');
    return;
  }
  try {
    await ElMessageBox.confirm(
      `将永久删除选中的 ${ids.length} 条订单，不可恢复。确定？`,
      '批量删除',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    );
    const res = await orderApi.batchDeleteOrders(ids);
    if (res.success) {
      const n = res.data?.deletedCount ?? 0;
      ElMessage.success(`已删除 ${n} 条订单`);
      clearCardSelection();
      fetchList();
    } else {
      ElMessage.error(res.message || '删除失败');
    }
  } catch (err) {
    if (err !== 'cancel') ElMessage.error(err.message || '删除失败');
  }
};

const handleSizeChange = () => {
  clearCardSelection();
  page.value = 1;
  fetchList();
};

watch(pageSize, () => {
  clearCardSelection();
});

onMounted(fetchList);
</script>

<template>
  <div class="page">
    <div class="head">
      <h2>订单维护</h2>
      <p class="sub">查询全部订单；取消订单（管理员与店员）。批量删除仅管理员。</p>
    </div>

    <div class="toolbar">
      <el-select v-model="statusFilter" placeholder="订单状态" clearable style="width: 140px" @change="onSearch">
        <el-option v-for="opt in statusOptions" :key="opt.value || 'all'" :label="opt.label" :value="opt.value" />
      </el-select>
      <el-input
        v-model="keyword"
        placeholder="订单号 / 用户名 / 手机号"
        clearable
        style="width: 260px"
        @clear="onSearch"
        @keyup.enter="onSearch"
      />
      <el-button type="primary" @click="onSearch">搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
      <template v-if="isAdmin">
        <el-button type="danger" plain :disabled="!selectedIds.length" @click="batchDelete">
          批量删除{{ selectedIds.length ? `（${selectedIds.length}）` : '' }}
        </el-button>
      </template>
    </div>

    <div v-loading="loading" class="card-surface">
      <el-empty v-if="!loading && !list.length" description="暂无订单" />
      <div v-else class="card-grid">
        <el-card v-for="row in list" :key="rowId(row)" class="order-card" shadow="hover">
          <div class="card-head">
            <el-checkbox
              v-if="isAdmin"
              :model-value="isRowSelected(row)"
              class="card-check"
              @change="(v) => toggleRowSelected(row, !!v)"
            />
            <div class="card-head-main">
              <span class="card-order-no" :title="row.orderNumber">{{ row.orderNumber || rowId(row) }}</span>
              <el-tag :type="getStatusMeta(row.status).type" size="small" effect="light">
                {{ getStatusMeta(row.status).label }}
              </el-tag>
            </div>
          </div>

          <div class="card-meta">
            <div class="meta-row">
              <span class="meta-label">用户</span>
              <span class="meta-value">{{ userLabel(row) }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">金额</span>
              <span class="meta-value price">¥{{ Number(row.totalPrice || 0).toFixed(2) }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">下单时间</span>
              <span class="meta-value time">{{ formatDate(row.createdAt) }}</span>
            </div>
          </div>

          <p class="card-items" :title="itemsPreview(row)">{{ itemsPreview(row) }}</p>

          <div class="card-actions">
            <el-button type="primary" size="small" plain @click="goDetail(row)">详情</el-button>
            <el-button
              v-if="canCancel(row)"
              type="danger"
              size="small"
              plain
              @click="handleCancel(row)"
            >
              取消
            </el-button>
          </div>
        </el-card>
      </div>
    </div>

    <el-pagination
      v-model:current-page="page"
      v-model:page-size="pageSize"
      class="pager"
      :total="total"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="fetchList"
      @size-change="handleSizeChange"
    />
  </div>
</template>

<style scoped>
.page {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}
.head {
  margin-bottom: 16px;
}
.head h2 {
  margin: 0 0 8px;
  font-size: 20px;
  color: #303133;
}
.sub {
  margin: 0;
  font-size: 13px;
  color: #909399;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.pager {
  margin-top: 24px;
  justify-content: flex-end;
}

.card-surface {
  min-height: 200px;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.order-card {
  border-radius: 12px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  border: 1px solid var(--el-border-color-lighter);
}

.order-card:hover {
  transform: translateY(-2px);
}

.order-card :deep(.el-card__body) {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.card-check {
  margin-top: 2px;
  flex-shrink: 0;
}

.card-head-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
}

.card-order-no {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  word-break: break-all;
}

.card-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 0;
  border-top: 1px dashed var(--el-border-color-lighter);
  border-bottom: 1px dashed var(--el-border-color-lighter);
}

.meta-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
}

.meta-label {
  color: #909399;
  flex-shrink: 0;
  width: 64px;
}

.meta-value {
  color: #606266;
  word-break: break-all;
}

.meta-value.price {
  font-weight: 600;
  color: #f56c6c;
  font-size: 16px;
}

.meta-value.time {
  font-size: 12px;
}

.card-items {
  margin: 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.25em;
}

.card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 4px;
}
</style>
