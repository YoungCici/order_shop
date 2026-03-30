import Permission from '../models/Permission.js';

// 获取权限列表
export const getPermissionList = async (ctx) => {
  try {
    const { keyword, resource, status, page = 1, pageSize = 10 } = ctx.query;
    
    const query = {};
    
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { code: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }
    
    if (resource) {
      query.resource = resource;
    }
    
    if (status !== undefined) {
      query.status = status === 'true' || status === true;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);
    
    const [permissions, total] = await Promise.all([
      Permission.find(query)
        .sort({ resource: 1, action: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Permission.countDocuments(query),
    ]);
    
    ctx.body = {
      success: true,
      data: {
        list: permissions,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / parseInt(pageSize)),
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取权限列表失败',
    };
  }
};

// 获取所有权限（不分页）
export const getAllPermissions = async (ctx) => {
  try {
    const permissions = await Permission.find({ status: true })
      .select('name code description resource action')
      .sort({ resource: 1, action: 1 })
      .lean();
    
    ctx.body = {
      success: true,
      data: permissions,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取权限列表失败',
    };
  }
};

// 获取权限详情
export const getPermissionById = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const permission = await Permission.findById(id);
    
    if (!permission) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '权限不存在',
      };
      return;
    }
    
    ctx.body = {
      success: true,
      data: permission,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取权限详情失败',
    };
  }
};

// 创建权限
export const createPermission = async (ctx) => {
  try {
    const { name, code, description, resource, action, status } = ctx.request.body;
    
    if (!name || !code) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请提供权限名称和代码',
      };
      return;
    }
    
    const permission = new Permission({
      name,
      code: code.toUpperCase(),
      description: description || '',
      resource: resource || '',
      action: action || 'read',
      status: status !== undefined ? status : true,
    });
    
    await permission.save();
    
    ctx.status = 201;
    ctx.body = {
      success: true,
      message: '创建权限成功',
      data: permission,
    };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '权限名称或代码已存在',
      };
    } else {
      ctx.status = 500;
      ctx.body = {
        success: false,
        message: error.message || '创建权限失败',
      };
    }
  }
};

// 更新权限
export const updatePermission = async (ctx) => {
  try {
    const { id } = ctx.params;
    const { name, code, description, resource, action, status } = ctx.request.body;
    
    const permission = await Permission.findById(id);
    
    if (!permission) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '权限不存在',
      };
      return;
    }
    
    if (name !== undefined) permission.name = name;
    if (code !== undefined) permission.code = code.toUpperCase();
    if (description !== undefined) permission.description = description;
    if (resource !== undefined) permission.resource = resource;
    if (action !== undefined) permission.action = action;
    if (status !== undefined) permission.status = status;
    
    permission.updatedAt = new Date();
    await permission.save();
    
    ctx.body = {
      success: true,
      message: '更新权限成功',
      data: permission,
    };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '权限名称或代码已存在',
      };
    } else {
      ctx.status = 500;
      ctx.body = {
        success: false,
        message: error.message || '更新权限失败',
      };
    }
  }
};

// 删除权限
export const deletePermission = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const permission = await Permission.findByIdAndDelete(id);
    
    if (!permission) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '权限不存在',
      };
      return;
    }
    
    ctx.body = {
      success: true,
      message: '删除权限成功',
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '删除权限失败',
    };
  }
};
