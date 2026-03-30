import Router from 'koa-router';
import { sendCode, getCodeForDebug } from '../controllers/smsController.js';

const router = new Router({
  prefix: '/api/sms',
});

// 发送验证码
router.post('/send', sendCode);

// 获取验证码（仅开发环境，用于调试）
router.get('/code', getCodeForDebug);

export default router;
