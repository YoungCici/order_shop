import mongoose from 'mongoose';
import NavMenuConfig from '../models/NavMenuConfig.js';

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

async function hasChildMenus(id) {
  const n = await NavMenuConfig.countDocuments({ parentId: id });
  return n > 0;
}

/** 检查 newParentId 是否为 nodeId 或其后代，避免环 */
async function isAncestorOrSelf(nodeId, newParentId) {
  if (!newParentId || !nodeId) return false;
  if (newParentId.toString() === nodeId.toString()) return true;
  let current = await NavMenuConfig.findById(newParentId).select('parentId').lean();
  const visited = new Set();
  while (current && current.parentId) {
    const pid = current.parentId.toString();
    if (pid === nodeId.toString()) return true;
    if (visited.has(pid)) break;
    visited.add(pid);
    current = await NavMenuConfig.findById(current.parentId).select('parentId').lean();
  }
  return false;
}

function buildNavMenuTree(flat) {
  const map = new Map();
  flat.forEach((item) => {
    map.set(item._id.toString(), { ...item, children: [] });
  });
  const roots = [];
  map.forEach((node) => {
    const pid = node.parentId ? node.parentId.toString() : null;
    if (pid && map.has(pid)) {
      map.get(pid).children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

// 分页列表
export const getNavMenuConfigList = async (ctx) => {
  try {
    const { keyword, status, page = 1, pageSize = 10 } = ctx.query;
    const query = {};

    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { path: { $regex: keyword, $options: 'i' } },
        { remark: { $regex: keyword, $options: 'i' } },
      ];
    }
    if (status !== undefined && status !== '') {
      query.status = status === 'true' || status === true;
    }

    const skip = (Number.parseInt(page, 10) - 1) * Number.parseInt(pageSize, 10);
    const limit = Number.parseInt(pageSize, 10);

    const [list, total] = await Promise.all([
      NavMenuConfig.find(query)
        .populate('parentId', 'title path')
        .sort({ sort: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      NavMenuConfig.countDocuments(query),
    ]);

    ctx.body = {
      success: true,
      data: {
        list,
        total,
        page: Number.parseInt(page, 10),
        pageSize: limit,
        totalPages: Math.ceil(total / limit) || 0,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '获取菜单配置失败' };
  }
};

// 下拉 / 父级选择：全部（不分页）
export const getNavMenuConfigAll = async (ctx) => {
  try {
    const list = await NavMenuConfig.find({})
      .select('title path parentId sort')
      .sort({ sort: 1, title: 1 })
      .lean();
    ctx.body = { success: true, data: list };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '获取菜单列表失败' };
  }
};

// 树形（可选：仅启用）
export const getNavMenuConfigTree = async (ctx) => {
  try {
    const { onlyActive } = ctx.query;
    const query = {};
    if (onlyActive === 'true' || onlyActive === true) {
      query.status = true;
    }
    const flat = await NavMenuConfig.find(query).sort({ sort: 1, title: 1 }).lean();
    ctx.body = { success: true, data: buildNavMenuTree(flat) };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '获取菜单树失败' };
  }
};

/** 顶栏等公开展示：仅返回启用菜单，无需登录 */
export const getNavMenuConfigTreePublic = async (ctx) => {
  try {
    const flat = await NavMenuConfig.find({ status: true })
      .select('title path parentId sort icon')
      .sort({ sort: 1, title: 1 })
      .lean();
    ctx.body = { success: true, data: buildNavMenuTree(flat) };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '获取菜单失败' };
  }
};

export const getNavMenuConfigById = async (ctx) => {
  try {
    const { id } = ctx.params;
    if (!isValidObjectId(id)) {
      ctx.status = 400;
      ctx.body = { success: false, message: '无效的 ID' };
      return;
    }
    const doc = await NavMenuConfig.findById(id).populate('parentId', 'title path').lean();
    if (!doc) {
      ctx.status = 404;
      ctx.body = { success: false, message: '记录不存在' };
      return;
    }
    ctx.body = { success: true, data: doc };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '获取详情失败' };
  }
};

export const createNavMenuConfig = async (ctx) => {
  try {
    const { title, path, icon, parentId, sort, status, remark } = ctx.request.body || {};

    if (!title || !path) {
      ctx.status = 400;
      ctx.body = { success: false, message: '名称与路由路径不能为空' };
      return;
    }

    let parent = null;
    if (parentId) {
      if (!isValidObjectId(parentId)) {
        ctx.status = 400;
        ctx.body = { success: false, message: '无效的父级菜单' };
        return;
      }
      parent = await NavMenuConfig.findById(parentId);
      if (!parent) {
        ctx.status = 400;
        ctx.body = { success: false, message: '父级菜单不存在' };
        return;
      }
    }

    const exists = await NavMenuConfig.findOne({ path });
    if (exists) {
      ctx.status = 400;
      ctx.body = { success: false, message: '路径已存在，请使用其它路径' };
      return;
    }

    const doc = await NavMenuConfig.create({
      title,
      path,
      icon: icon ?? '',
      parentId: parentId || null,
      sort: sort ?? 0,
      status: status !== false,
      remark: remark ?? '',
    });

    ctx.body = { success: true, message: '创建成功', data: doc };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = { success: false, message: '路径已存在' };
      return;
    }
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '创建失败' };
  }
};

export const updateNavMenuConfig = async (ctx) => {
  try {
    const { id } = ctx.params;
    if (!isValidObjectId(id)) {
      ctx.status = 400;
      ctx.body = { success: false, message: '无效的 ID' };
      return;
    }

    const { title, path, icon, parentId, sort, status, remark } = ctx.request.body || {};
    const doc = await NavMenuConfig.findById(id);
    if (!doc) {
      ctx.status = 404;
      ctx.body = { success: false, message: '记录不存在' };
      return;
    }

    let newParentId = doc.parentId;
    if (parentId !== undefined) {
      if (parentId === null || parentId === '') {
        newParentId = null;
      } else {
        if (!isValidObjectId(parentId)) {
          ctx.status = 400;
          ctx.body = { success: false, message: '无效的父级菜单' };
          return;
        }
        const parent = await NavMenuConfig.findById(parentId);
        if (!parent) {
          ctx.status = 400;
          ctx.body = { success: false, message: '父级菜单不存在' };
          return;
        }
        const circular = await isAncestorOrSelf(id, parentId);
        if (circular) {
          ctx.status = 400;
          ctx.body = { success: false, message: '不能将父级设为自身或子级菜单' };
          return;
        }
        newParentId = parentId;
      }
    }

    if (path !== undefined && path !== doc.path) {
      const exists = await NavMenuConfig.findOne({ path, _id: { $ne: id } });
      if (exists) {
        ctx.status = 400;
        ctx.body = { success: false, message: '路径已被其它菜单使用' };
        return;
      }
      doc.path = path;
    }
    if (title !== undefined) doc.title = title;
    if (icon !== undefined) doc.icon = icon;
    if (sort !== undefined) doc.sort = sort;
    if (status !== undefined) doc.status = status;
    if (remark !== undefined) doc.remark = remark;
    doc.parentId = newParentId;

    await doc.save();
    ctx.body = { success: true, message: '更新成功', data: doc };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = { success: false, message: '路径已存在' };
      return;
    }
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '更新失败' };
  }
};

export const deleteNavMenuConfig = async (ctx) => {
  try {
    const { id } = ctx.params;
    if (!isValidObjectId(id)) {
      ctx.status = 400;
      ctx.body = { success: false, message: '无效的 ID' };
      return;
    }

    if (await hasChildMenus(id)) {
      ctx.status = 400;
      ctx.body = { success: false, message: '请先删除或调整子菜单后再删除该项' };
      return;
    }

    const doc = await NavMenuConfig.findByIdAndDelete(id);
    if (!doc) {
      ctx.status = 404;
      ctx.body = { success: false, message: '记录不存在' };
      return;
    }
    ctx.body = { success: true, message: '删除成功' };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '删除失败' };
  }
};
