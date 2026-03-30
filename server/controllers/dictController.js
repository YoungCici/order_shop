import DictEntry from '../models/DictEntry.js';

export const getDictList = async (ctx) => {
  try {
    const { category, keyword, page = 1, pageSize = 10 } = ctx.query;
    const query = {};
    if (category) query.category = category;
    if (keyword) {
      query.$or = [
        { code: { $regex: keyword, $options: 'i' } },
        { label: { $regex: keyword, $options: 'i' } },
        { value: { $regex: keyword, $options: 'i' } },
      ];
    }
    const skip = (Number.parseInt(page, 10) - 1) * Number.parseInt(pageSize, 10);
    const limit = Number.parseInt(pageSize, 10);
    const [list, total] = await Promise.all([
      DictEntry.find(query).sort({ category: 1, sort: 1 }).skip(skip).limit(limit).lean(),
      DictEntry.countDocuments(query),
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
    ctx.body = { success: false, message: error.message || '获取字典失败' };
  }
};

export const createDict = async (ctx) => {
  try {
    const row = await DictEntry.create(ctx.request.body || {});
    ctx.body = { success: true, message: '创建成功', data: row };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = { success: false, message: '同一分类下编码已存在' };
      return;
    }
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '创建失败' };
  }
};

export const updateDict = async (ctx) => {
  try {
    const { id } = ctx.params;
    const row = await DictEntry.findByIdAndUpdate(id, ctx.request.body || {}, { new: true });
    if (!row) {
      ctx.status = 404;
      ctx.body = { success: false, message: '记录不存在' };
      return;
    }
    ctx.body = { success: true, message: '更新成功', data: row };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message || '更新失败' };
  }
};

export const deleteDict = async (ctx) => {
  try {
    const row = await DictEntry.findByIdAndDelete(ctx.params.id);
    if (!row) {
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
