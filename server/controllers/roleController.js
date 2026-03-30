import Role from '../models/Role.js';
import Permission from '../models/Permission.js';

// 获取角色列表
export const getRoleList = async (ctx) => {
  try {
    const { keyword, status, page = 1, pageSize = 10 } = ctx.query;
    
    const query = {};
    
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { code: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }
    
    if (status !== undefined) {
      query.status = status === 'true' || status === true;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);
    
    const [roles, total] = await Promise.all([
      Role.find(query)
        .populate('permissions', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Role.countDocuments(query),
    ]);
    
    ctx.body = {
      success: true,
      data: {
        list: roles,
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
      message: error.message || '获取角色列表失败',
    };
  }
};

// 获取所有角色（不分页）
export const getAllRoles = async (ctx) => {
  try {
    const roles = await Role.find({ status: true })
      .populate('permissions', 'name code')
      .select('name code description')
      .lean();
    
    ctx.body = {
      success: true,
      data: roles,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取角色列表失败',
    };
  }
};

// 获取角色详情
export const getRoleById = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const role = await Role.findById(id).populate('permissions');
    
    if (!role) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '角色不存在',
      };
      return;
    }
    
    ctx.body = {
      success: true,
      data: role,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取角色详情失败',
    };
  }
};

// 创建角色
export const createRole = async (ctx) => {
  try {
    const { name, code, description, permissions, status } = ctx.request.body;
    
    if (!name || !code) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请提供角色名称和代码',
      };
      return;
    }
    
    // 验证权限ID
    if (permissions && permissions.length > 0) {
      const validPermissions = await Permission.find({
        _id: { $in: permissions },
      });
      if (validPermissions.length !== permissions.length) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '部分权限不存在',
        };
        return;
      }
    }
    
    const role = new Role({
      name,
      code: code.toUpperCase(),
      description: description || '',
      permissions: permissions || [],
      status: status !== undefined ? status : true,
    });
    
    await role.save();
    await role.populate('permissions', 'name code');
    
    ctx.status = 201;
    ctx.body = {
      success: true,
      message: '创建角色成功',
      data: role,
    };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '角色名称或代码已存在',
      };
    } else {
      ctx.status = 500;
      ctx.body = {
        success: false,
        message: error.message || '创建角色失败',
      };
    }
  }
};

// 更新角色
export const updateRole = async (ctx) => {
  try {
    const { id } = ctx.params;
    const { name, code, description, permissions, status } = ctx.request.body;
    
    const role = await Role.findById(id);
    
    if (!role) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '角色不存在',
      };
      return;
    }
    
    if (name !== undefined) role.name = name;
    if (code !== undefined) role.code = code.toUpperCase();
    if (description !== undefined) role.description = description;
    if (status !== undefined) role.status = status;
    
    if (permissions !== undefined) {
      // 验证权限ID
      if (permissions.length > 0) {
        const validPermissions = await Permission.find({
          _id: { $in: permissions },
        });
        if (validPermissions.length !== permissions.length) {
          ctx.status = 400;
          ctx.body = {
            success: false,
            message: '部分权限不存在',
          };
          return;
        }
      }
      role.permissions = permissions;
    }
    
    role.updatedAt = new Date();
    await role.save();
    await role.populate('permissions', 'name code');
    
    ctx.body = {
      success: true,
      message: '更新角色成功',
      data: role,
    };
  } catch (error) {
    if (error.code === 11000) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '角色名称或代码已存在',
      };
    } else {
      ctx.status = 500;
      ctx.body = {
        success: false,
        message: error.message || '更新角色失败',
      };
    }
  }
};

// 删除角色
export const deleteRole = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const role = await Role.findByIdAndDelete(id);
    
    if (!role) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '角色不存在',
      };
      return;
    }
    
    ctx.body = {
      success: true,
      message: '删除角色成功',
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '删除角色失败',
    };
  }
};
