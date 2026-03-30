# Koa2 + MongoDB 后端服务

基于 Node.js + Koa2 + MongoDB 的后端 API 服务。

## 功能特性

- ✅ Koa2 框架
- ✅ MongoDB 数据库（使用 Mongoose）
- ✅ JWT 身份认证
- ✅ 用户注册/登录
- ✅ 密码加密（bcrypt）
- ✅ 错误处理中间件
- ✅ CORS 支持
- ✅ 环境变量配置

## 项目结构

```
server/
├── app.js                 # 应用入口文件
├── package.json          # 项目配置
├── .env.example          # 环境变量示例
├── config/               # 配置文件
│   ├── database.js       # 数据库连接
│   └── config.js         # 应用配置
├── controllers/          # 控制器
│   └── userController.js # 用户控制器
├── models/               # 数据模型
│   └── User.js           # 用户模型
├── routes/               # 路由
│   ├── user.js           # 用户路由
│   └── api.js            # API 路由
├── middleware/           # 中间件
│   ├── auth.js           # 认证中间件
│   └── errorHandler.js   # 错误处理
└── utils/                # 工具函数
    └── response.js       # 响应工具
```

## 快速开始

### 1. 安装依赖

```bash
cd server
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，设置你的 MongoDB 连接字符串和其他配置。

### 3. 启动 MongoDB

确保 MongoDB 服务正在运行。如果使用本地 MongoDB：

```bash
# Windows
net start MongoDB

# macOS/Linux
sudo systemctl start mongod
```

### 4. 启动服务

开发模式（使用 nodemon，自动重启）：

```bash
npm run dev
```

生产模式：

```bash
npm start
```

服务将在 `http://localhost:3000` 启动。

## API 接口

### 公开接口

- `GET /` - 欢迎信息
- `GET /api/test` - 测试接口
- `POST /api/users/register` - 用户注册
- `POST /api/users/login` - 用户登录

### 需要认证的接口

在请求头中添加：`Authorization: Bearer <token>`

- `GET /api/users/me` - 获取当前用户信息
- `GET /api/users/all` - 获取所有用户（需要登录）
- `GET /api/protected` - 受保护的测试接口

## 请求示例

### 用户注册

```bash
POST /api/users/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "123456"
}
```

### 用户登录

```bash
POST /api/users/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "123456"
}
```

### 获取用户信息

```bash
GET /api/users/me
Authorization: Bearer <your-token>
```

## 技术栈

- **Node.js** - JavaScript 运行时
- **Koa2** - Web 框架
- **MongoDB** - 数据库
- **Mongoose** - MongoDB 对象建模工具
- **JWT** - JSON Web Token 身份认证
- **bcryptjs** - 密码加密
- **dotenv** - 环境变量管理

## 开发建议

1. 使用 Postman 或类似工具测试 API
2. 生产环境请修改 JWT_SECRET 为强密钥
3. 配置合适的 CORS 源地址
4. 添加更多中间件（如请求限流、日志记录等）

## 许可证

ISC
