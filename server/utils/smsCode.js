// 验证码存储（内存存储，生产环境建议使用Redis）
const codeStore = new Map();

// 验证码有效期（5分钟）
const CODE_EXPIRE_TIME = 5 * 60 * 1000;

// 生成6位随机验证码
const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 发送验证码（模拟，实际应该调用短信服务商API）
export const sendSmsCode = (phone) => {
  // 检查是否在1分钟内已发送过
  const existingCode = codeStore.get(phone);
  if (existingCode && Date.now() - existingCode.sendTime < 60 * 1000) {
    return {
      success: false,
      message: '验证码发送过于频繁，请稍后再试',
    };
  }

  // 生成验证码
  const code = generateCode();
  const sendTime = Date.now();

  // 存储验证码
  codeStore.set(phone, {
    code,
    sendTime,
    expireTime: sendTime + CODE_EXPIRE_TIME,
    verified: false,
  });

  // 模拟发送短信（实际应该调用短信服务商API）
  console.log(`[模拟短信] 发送验证码到 ${phone}: ${code}`);

  // 清理过期验证码
  setTimeout(() => {
    const stored = codeStore.get(phone);
    if (stored && Date.now() > stored.expireTime) {
      codeStore.delete(phone);
    }
  }, CODE_EXPIRE_TIME);

  return {
    success: true,
    message: '验证码已发送',
    code, // 开发环境返回验证码，生产环境应该删除
  };
};

// 验证验证码
export const verifyCode = (phone, code) => {
  const stored = codeStore.get(phone);

  if (!stored) {
    return {
      success: false,
      message: '验证码不存在或已过期',
    };
  }

  if (Date.now() > stored.expireTime) {
    codeStore.delete(phone);
    return {
      success: false,
      message: '验证码已过期',
    };
  }

  if (stored.code !== code) {
    return {
      success: false,
      message: '验证码错误',
    };
  }

  // 标记为已验证
  stored.verified = true;
  return {
    success: true,
    message: '验证码正确',
  };
};

// 删除验证码（验证成功后调用）
export const deleteCode = (phone) => {
  codeStore.delete(phone);
};

// 获取验证码（仅用于开发调试）
export const getCode = (phone) => {
  const stored = codeStore.get(phone);
  return stored ? stored.code : null;
};
