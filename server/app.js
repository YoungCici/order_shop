import Koa from 'koa';
import Router from 'koa-router';
import bodyParser from 'koa-bodyparser';
import cors from 'koa-cors';
import json from 'koa-json';
import logger from 'koa-logger';
import dotenv from 'dotenv';
import { connectDB } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import userRoutes from './routes/user.js';
import apiRoutes from './routes/api.js';
import menuRoutes from './routes/menu.js';
import smsRoutes from './routes/sms.js';
import roleRoutes from './routes/role.js';
import permissionRoutes from './routes/permission.js';
import uploadRoutes from './routes/upload.js';
import orderRoutes from './routes/order.js';
import navMenuConfigRoutes from './routes/navMenuConfig.js';
import dictRoutes from './routes/dict.js';
import serve from 'koa-static';
import mount from 'koa-mount';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 加载环境变量
dotenv.config();

const app = new Koa();
const router = new Router();

// 连接 MongoDB
connectDB();

// 中间件
app.use(cors());
app.use(bodyParser());
app.use(json());
app.use(logger());
app.use(errorHandler);

// 静态文件服务（提供上传的图片访问）
// 将 uploads 目录挂载到 /uploads 路径
app.use(mount('/uploads', serve(path.join(__dirname, 'uploads'))));

// 路由
router.get('/', async (ctx) => {
  console.log('router====');
  ctx.body = {
    message: 'Welcome to Koa2 + MongoDB API',
    version: '1.0.0'
  };
});

// 注册路由
app.use(router.routes()).use(router.allowedMethods());
app.use(userRoutes.routes()).use(userRoutes.allowedMethods());
app.use(apiRoutes.routes()).use(apiRoutes.allowedMethods());
app.use(menuRoutes.routes()).use(menuRoutes.allowedMethods());
app.use(smsRoutes.routes()).use(smsRoutes.allowedMethods());
app.use(roleRoutes.routes()).use(roleRoutes.allowedMethods());
app.use(permissionRoutes.routes()).use(permissionRoutes.allowedMethods());
app.use(uploadRoutes.routes()).use(uploadRoutes.allowedMethods());
app.use(orderRoutes.routes()).use(orderRoutes.allowedMethods());
app.use(navMenuConfigRoutes.routes()).use(navMenuConfigRoutes.allowedMethods());
app.use(dictRoutes.routes()).use(dictRoutes.allowedMethods());

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});

export default app;
