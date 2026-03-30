import Router from 'koa-router';
import { authenticate } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api',
});

// 测试路由
router.get('/test', async (ctx) => {
  ctx.body = {
    success: true,
    message: 'API is working!',
    timestamp: new Date().toISOString(),
  };
});

// 需要认证的测试路由
router.get('/protected', authenticate, async (ctx) => {
  ctx.body = {
    success: true,
    message: 'This is a protected route',
    user: ctx.state.user,
  };
});

export default router;
