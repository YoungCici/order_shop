import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Menu from '../models/Menu.js';
import User from '../models/User.js';
import { success, error } from '../utils/response.js';
import { getUserRoleCodes, canViewAllOrders, isAdminRole } from '../utils/userRoles.js';

// 创建订单
export const createOrder = async (ctx) => {
  try {
    const { items, remark } = ctx.request.body;
    const userId = ctx.state.user.userId;

    if (!items || !Array.isArray(items) || items.length === 0) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '订单商品列表不能为空',
      };
      return;
    }

    // 验证商品信息并计算总价
    let totalPrice = 0;
    const validatedItems = [];

    for (const item of items) {
      if (!item.menuId || !item.quantity || item.quantity <= 0) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '商品信息不完整',
        };
        return;
      }

      // 验证菜单是否存在
      const menu = await Menu.findById(item.menuId);
      if (!menu) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: `商品 ${item.menuId} 不存在`,
        };
        return;
      }

      if (!menu.status) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: `商品 ${menu.name} 已下架`,
        };
        return;
      }

      const itemPrice = menu.price * item.quantity;
      totalPrice += itemPrice;

      validatedItems.push({
        menuId: menu._id,
        name: menu.name,
        price: menu.price,
        quantity: item.quantity,
        image: menu.image || menu.images?.[0] || '',
        category: menu.category,
        spiciness: menu.spiciness,
      });
    }

    // 创建订单
    const order = new Order({
      userId,
      items: validatedItems,
      totalPrice,
      remark: remark || '',
      status: 'pending',
    });

    await order.save();
    await order.populate('userId', 'username phone');

    ctx.status = 201;
    ctx.body = {
      success: true,
      message: '订单创建成功',
      data: { order },
    };
  } catch (err) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: err.message || '创建订单失败',
    };
  }
};

// 获取订单列表
export const getOrderList = async (ctx) => {
  try {
    const userId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(userId);
    const viewAll = canViewAllOrders(roleCodes);
    const { status, page = 1, pageSize = 10 } = ctx.query;

    const query = viewAll ? {} : { userId };

    if (status) {
      query.status = status;
    }

    const skip = (Number.parseInt(page) - 1) * Number.parseInt(pageSize);
    const limit = Number.parseInt(pageSize);

    let listQuery = Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    if (viewAll) {
      listQuery = listQuery.populate('userId', 'username phone');
    }
    const [orders, total] = await Promise.all([listQuery.lean(), Order.countDocuments(query)]);

    success(ctx, {
      list: orders,
      total,
      page: Number.parseInt(page),
      pageSize: Number.parseInt(pageSize),
      totalPages: Math.ceil(total / Number.parseInt(pageSize)),
    }, '获取订单列表成功');
  } catch (err) {
    ctx.status = 500;
    error(ctx, err.message || '获取订单列表失败', 500);
  }
};

// 获取订单详情
export const getOrderById = async (ctx) => {
  try {
    const { id } = ctx.params;
    const userId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(userId);
    const viewAll = canViewAllOrders(roleCodes);

    const order = viewAll
      ? await Order.findById(id).populate('userId', 'username phone').lean()
      : await Order.findOne({ _id: id, userId }).lean();

    if (!order) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '订单不存在',
      };
      return;
    }

    ctx.body = {
      success: true,
      message: '获取订单详情成功',
      data: { order },
    };
  } catch (err) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: err.message || '获取订单详情失败',
    };
  }
};

// 取消订单（本人任意；ADMIN/STAFF 可取消任意订单）
export const cancelOrder = async (ctx) => {
  try {
    const { id } = ctx.params;
    const userId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(userId);
    const viewAll = canViewAllOrders(roleCodes);

    const order = viewAll
      ? await Order.findById(id)
      : await Order.findOne({ _id: id, userId });

    if (!order) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '订单不存在',
      };
      return;
    }

    // 只能取消待处理或已确认的订单
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '该订单无法取消',
      };
      return;
    }

    order.status = 'cancelled';
    order.updatedAt = new Date();
    await order.save();

    ctx.body = {
      success: true,
      message: '订单已取消',
      data: { order },
    };
  } catch (err) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: err.message || '取消订单失败',
    };
  }
};

// 完成订单（用户功能）
export const completeOrder = async (ctx) => {
  try {
    const { id } = ctx.params;
    const userId = ctx.state.user.userId;

    const order = await Order.findOne({ _id: id, userId });

    if (!order) {
      return error(ctx, '订单不存在', 404);
    }

    // 只能完成待处理或已确认的订单
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      return error(ctx, '该订单无法完成', 400);
    }

    order.status = 'completed';
    order.updatedAt = new Date();
    await order.save();

    return success(ctx, { order }, '订单已完成');
  } catch (err) {
    console.error('完成订单失败:', err);
    return error(ctx, err.message || '完成订单失败', 500);
  }
};

// 更新订单状态（管理员功能）
export const updateOrderStatus = async (ctx) => {
  try {
    const userId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(userId);
    if (!canViewAllOrders(roleCodes)) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    const { id } = ctx.params;
    const { status } = ctx.request.body;

    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (!status || !validStatuses.includes(status)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '无效的订单状态',
      };
      return;
    }

    const order = await Order.findById(id);

    if (!order) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '订单不存在',
      };
      return;
    }

    order.status = status;
    order.updatedAt = new Date();
    await order.save();

    ctx.body = {
      success: true,
      message: '订单状态更新成功',
      data: { order },
    };
  } catch (err) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: err.message || '更新订单状态失败',
    };
  }
};

// 更新订单（添加商品到现有订单）
export const updateOrder = async (ctx) => {
  try {
    const { id } = ctx.params;
    const { items } = ctx.request.body;
    const userId = ctx.state.user.userId;

    const order = await Order.findOne({ _id: id, userId });

    if (!order) {
      return error(ctx, '订单不存在', 404);
    }

    // 只能更新待处理或已确认的订单
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      return error(ctx, '该订单无法修改', 400);
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return error(ctx, '订单商品列表不能为空', 400);
    }

    // 验证新添加的商品
    const validatedNewItems = [];
    let newTotalPrice = 0;

    for (const item of items) {
      if (!item.menuId || !item.quantity || item.quantity <= 0) {
        return error(ctx, '商品信息不完整', 400);
      }

      const menu = await Menu.findById(item.menuId);
      if (!menu) {
        return error(ctx, `商品 ${item.menuId} 不存在`, 400);
      }

      if (!menu.status) {
        return error(ctx, `商品 ${menu.name} 已下架`, 400);
      }

      const itemPrice = menu.price * item.quantity;
      newTotalPrice += itemPrice;

      validatedNewItems.push({
        menuId: menu._id,
        name: menu.name,
        price: menu.price,
        quantity: item.quantity,
        image: menu.image || menu.images?.[0] || '',
        category: menu.category,
        spiciness: menu.spiciness,
      });
    }

    // 合并现有商品和新商品（相同商品累加数量）
    const existingItemsMap = new Map();
    order.items.forEach(item => {
      const key = item.menuId.toString();
      if (existingItemsMap.has(key)) {
        existingItemsMap.get(key).quantity += item.quantity;
      } else {
        existingItemsMap.set(key, { ...item.toObject() });
      }
    });

    // 添加新商品
    validatedNewItems.forEach(newItem => {
      const key = newItem.menuId.toString();
      if (existingItemsMap.has(key)) {
        existingItemsMap.get(key).quantity += newItem.quantity;
      } else {
        existingItemsMap.set(key, newItem);
      }
    });

    // 计算总价
    let totalPrice = 0;
    const mergedItems = Array.from(existingItemsMap.values());
    mergedItems.forEach(item => {
      totalPrice += item.price * item.quantity;
    });

    // 更新订单
    order.items = mergedItems;
    order.totalPrice = totalPrice;
    order.updatedAt = new Date();
    
    // 标记 items 数组已修改，确保 Mongoose 能检测到变化
    order.markModified('items');
    
    await order.save();

    return success(ctx, { order }, '订单更新成功');
  } catch (err) {
    console.error('更新订单失败:', err);
    return error(ctx, err.message || '更新订单失败', 500);
  }
};

// 更新订单商品数量
export const updateOrderItem = async (ctx) => {
  try {
    const { id, itemIndex } = ctx.params;
    const { quantity } = ctx.request.body;
    const userId = ctx.state.user.userId;

    if (!quantity || quantity <= 0) {
      return error(ctx, '商品数量必须大于0', 400);
    }

    const order = await Order.findOne({ _id: id, userId });

    if (!order) {
      return error(ctx, '订单不存在', 404);
    }

    // 只能更新待处理或已确认的订单
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      return error(ctx, '该订单无法修改', 400);
    }

    const index = Number.parseInt(itemIndex);
    if (index < 0 || index >= order.items.length) {
      return error(ctx, '商品索引无效', 400);
    }

    // 更新商品数量
    order.items[index].quantity = quantity;
    
    // 标记 items 数组已修改，确保 Mongoose 能检测到变化
    order.markModified('items');

    // 重新计算总价
    let totalPrice = 0;
    order.items.forEach(item => {
      totalPrice += item.price * item.quantity;
    });
    order.totalPrice = totalPrice;
    order.updatedAt = new Date();
    await order.save();

    return success(ctx, { order }, '商品数量更新成功');
  } catch (err) {
    console.error('更新订单商品失败:', err);
    return error(ctx, err.message || '更新订单商品失败', 500);
  }
};

// 删除订单中的商品行（仅 ADMIN）
export const deleteOrderItem = async (ctx) => {
  try {
    const { id, itemIndex } = ctx.params;
    const requesterId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(requesterId);
    if (!isAdminRole(roleCodes)) {
      return error(ctx, '无权限操作', 403);
    }

    const order = await Order.findById(id);

    if (!order) {
      return error(ctx, '订单不存在', 404);
    }

    // 只能更新待处理或已确认的订单
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      return error(ctx, '该订单无法修改', 400);
    }

    const index = Number.parseInt(itemIndex);
    if (index < 0 || index >= order.items.length) {
      return error(ctx, '商品索引无效', 400);
    }

    // 如果订单只有一个商品，不能删除
    if (order.items.length === 1) {
      return error(ctx, '订单至少需要保留一个商品', 400);
    }

    // 删除商品
    order.items.splice(index, 1);
    
    // 标记 items 数组已修改，确保 Mongoose 能检测到变化
    order.markModified('items');

    // 重新计算总价
    let totalPrice = 0;
    order.items.forEach(item => {
      totalPrice += item.price * item.quantity;
    });
    order.totalPrice = totalPrice;
    order.updatedAt = new Date();
    await order.save();

    return success(ctx, { order }, '商品删除成功');
  } catch (err) {
    console.error('删除订单商品失败:', err);
    return error(ctx, err.message || '删除订单商品失败', 500);
  }
};

// 获取所有订单（ADMIN / STAFF）；keyword：订单号 / 用户名 / 手机号 模糊匹配
export const getAllOrders = async (ctx) => {
  try {
    const requesterId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(requesterId);
    if (!canViewAllOrders(roleCodes)) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限访问' };
      return;
    }

    const { status, userId, page = 1, pageSize = 10, keyword } = ctx.query;

    const filters = [];
    if (status) filters.push({ status });
    if (userId) filters.push({ userId });

    if (keyword && String(keyword).trim()) {
      const kw = String(keyword).trim();
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, 'i');
      const userIds = await User.find({
        $or: [{ username: re }, { phone: re }],
      }).distinct('_id');
      const keywordOr = [{ orderNumber: re }];
      if (userIds.length) keywordOr.push({ userId: { $in: userIds } });
      filters.push({ $or: keywordOr });
    }

    const query =
      filters.length === 0 ? {} : filters.length === 1 ? filters[0] : { $and: filters };

    // 分页
    const skip = (Number.parseInt(page) - 1) * Number.parseInt(pageSize);
    const limit = Number.parseInt(pageSize);

    // 查询数据
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('userId', 'username phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(query),
    ]);

    success(ctx, {
      list: orders,
      total,
      page: Number.parseInt(page),
      pageSize: Number.parseInt(pageSize),
      totalPages: Math.ceil(total / Number.parseInt(pageSize)),
    }, '获取订单列表成功');
  } catch (err) {
    ctx.status = 500;
    error(ctx, err.message || '获取订单列表失败', 500);
  }
};

// 批量删除订单（仅 ADMIN）
export const deleteOrdersBatch = async (ctx) => {
  try {
    const requesterId = ctx.state.user.userId;
    const roleCodes = await getUserRoleCodes(requesterId);
    if (!isAdminRole(roleCodes)) {
      return error(ctx, '无权限操作', 403);
    }

    const { ids } = ctx.request.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return error(ctx, '请提供要删除的订单 ID 列表', 400);
    }

    const objectIds = [...new Set(ids)]
      .filter((id) => mongoose.isValidObjectId(String(id)))
      .map((id) => new mongoose.Types.ObjectId(String(id)));

    if (objectIds.length === 0) {
      return error(ctx, '无效的订单 ID', 400);
    }

    const result = await Order.deleteMany({ _id: { $in: objectIds } });
    success(ctx, { deletedCount: result.deletedCount }, '批量删除完成');
  } catch (err) {
    error(ctx, err.message || '批量删除失败', 500);
  }
};
