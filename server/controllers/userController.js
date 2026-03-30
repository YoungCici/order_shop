import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import config from '../config/config.js';
import { verifyCode, deleteCode } from '../utils/smsCode.js';

async function getSafeUser(userDocOrId) {
  const id = userDocOrId?._id ?? userDocOrId;
  const user = await User.findById(id).select('-password').populate('roles', 'code').lean();
  if (!user) return null;
  let roleCodes = [];
  if (Array.isArray(user.rolesName) && user.rolesName.length > 0) {
    roleCodes = user.rolesName.filter(Boolean);
  } else {
    roleCodes = (user.roles || [])
      .map((r) => (r && typeof r === 'object' && r.code ? r.code : null))
      .filter(Boolean);
  }
  user.roleCodes = roleCodes;
  return user;
}

// 注册用户
export const register = async (ctx) => {
  try {
    const { username, phone, password, code } = ctx.request.body;

    // 验证输入
    if (!username || !phone || !password || !code) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请提供用户名、手机号、密码和验证码',
      };
      return;
    }

    // 验证手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请输入正确的手机号',
      };
      return;
    }

    // 验证验证码
    const codeResult = verifyCode(phone, code);
    if (!codeResult.success) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: codeResult.message,
      };
      return;
    }

    // 检查用户是否已存在
    const existingUser = await User.findOne({
      $or: [{ phone }, { username }],
    });

    if (existingUser) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '用户名或手机号已存在',
      };
      return;
    }

    const user = new User({ username, phone, password });
    await user.save();

    deleteCode(phone);

    const userPayload = await getSafeUser(user);

    const token = jwt.sign(
      { userId: user._id, username: user.username },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    ctx.status = 201;
    ctx.body = {
      success: true,
      message: '注册成功',
      data: {
        user: userPayload,
        token,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '注册失败',
    };
  }
};

// 用户登录（支持密码登录和验证码登录）
export const login = async (ctx) => {
  try {
    const { phone, password, code, loginType = 'password' } = ctx.request.body;

    if (!phone) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请提供手机号',
      };
      return;
    }

    // 验证手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请输入正确的手机号',
      };
      return;
    }

    // 查找用户
    let user;
    if (loginType === 'code') {
      // 验证码登录
      if (!code) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '请提供验证码',
        };
        return;
      }

      // 验证验证码
      const codeResult = verifyCode(phone, code);
      if (!codeResult.success) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: codeResult.message,
        };
        return;
      }

      // 查找用户
      user = await User.findOne({ phone });

      if (!user) {
        ctx.status = 401;
        ctx.body = {
          success: false,
          message: '手机号未注册，请先注册',
        };
        return;
      }

      // 删除已使用的验证码
      deleteCode(phone);
    } else {
      // 密码登录
      if (!password) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '请提供密码',
        };
        return;
      }

      // 查找用户（包含密码字段）
      user = await User.findOne({ phone }).select('+password');

      if (!user) {
        ctx.status = 401;
        ctx.body = {
          success: false,
          message: '手机号或密码错误',
        };
        return;
      }

      // 验证密码
      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        ctx.status = 401;
        ctx.body = {
          success: false,
          message: '手机号或密码错误',
        };
        return;
      }
    }

    const userPayload = await getSafeUser(user);

    const token = jwt.sign(
      { userId: user._id, username: user.username },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    ctx.body = {
      success: true,
      message: '登录成功',
      data: {
        user: userPayload,
        token,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '登录失败',
    };
  }
};

// 获取当前用户信息
export const getCurrentUser = async (ctx) => {
  try {
    const user = await getSafeUser(ctx.state.user.userId);

    if (!user) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '用户不存在',
      };
      return;
    }

    ctx.body = {
      success: true,
      data: {
        user,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取用户信息失败',
    };
  }
};

// 获取所有用户（管理员）
export const getAllUsers = async (ctx) => {
  try {
    const { keyword, page = 1, pageSize = 10 } = ctx.query;
    
    const query = {};
    
    if (keyword) {
      query.$or = [
        { username: { $regex: keyword, $options: 'i' } },
        { phone: { $regex: keyword, $options: 'i' } },
      ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);
    
    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .populate('roles', 'name code description')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);
    
    ctx.body = {
      success: true,
      data: {
        list: users,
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
      message: error.message || '获取用户列表失败',
    };
  }
};

// 分配用户角色
export const assignUserRoles = async (ctx) => {
  try {
    const { id } = ctx.params;
    const { roles } = ctx.request.body;
    
    if (!Array.isArray(roles)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '角色列表必须是数组',
      };
      return;
    }
    
    const user = await User.findById(id);
    
    if (!user) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '用户不存在',
      };
      return;
    }
    
    const Role = (await import('../models/Role.js')).default;
    if (roles.length > 0) {
      const validRoles = await Role.find({
        _id: { $in: roles },
        status: true,
      });
      if (validRoles.length !== roles.length) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '部分角色不存在或已禁用',
        };
        return;
      }
      const byId = new Map(validRoles.map((r) => [String(r._id), r]));
      user.roles = roles.map((rid) => byId.get(String(rid))._id);
      user.rolesName = roles.map((rid) => byId.get(String(rid)).code);
    } else {
      user.roles = [];
      user.rolesName = [];
    }
    await user.save();

    const userPayload = await getSafeUser(user);

    ctx.body = {
      success: true,
      message: '分配角色成功',
      data: {
        user: userPayload,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '分配角色失败',
    };
  }
};
