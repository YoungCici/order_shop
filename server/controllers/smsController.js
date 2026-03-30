import { sendSmsCode, verifyCode, getCode } from '../utils/smsCode.js';

// 发送验证码
export const sendCode = async (ctx) => {
  try {
    const { phone } = ctx.request.body;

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

    const result = sendSmsCode(phone);

    if (result.success) {
      ctx.body = {
        success: true,
        message: result.message,
        // 非 production 返回验证码便于本地调试（未设置 NODE_ENV 时也算非生产）
        ...(process.env.NODE_ENV !== 'production' && { code: result.code }),
      };
    } else {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: result.message,
      };
    }
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '发送验证码失败',
    };
  }
};

// 获取验证码（仅用于开发调试）
export const getCodeForDebug = async (ctx) => {
  try {
    const { phone } = ctx.query;

    if (!phone) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请提供手机号',
      };
      return;
    }

    // 仅开发环境可用
    if (process.env.NODE_ENV === 'production') {
      ctx.status = 403;
      ctx.body = {
        success: false,
        message: '此接口仅开发环境可用',
      };
      return;
    }

    const code = getCode(phone);

    if (code) {
      ctx.body = {
        success: true,
        data: { code },
      };
    } else {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '验证码不存在或已过期',
      };
    }
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取验证码失败',
    };
  }
};
