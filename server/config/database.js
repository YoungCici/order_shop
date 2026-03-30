import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vue3-node';

// 监听连接事件（在连接之前设置）
mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB connected successfully');
});

mongoose.connection.on('disconnected', () => {
  // 一次性脚本执行完后会主动 disconnect，属正常；若服务运行中频繁出现请先检查 MongoDB 进程与网络。
  console.log('ℹ️  MongoDB 连接已断开');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB error:', err);
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 MongoDB reconnected');
});

export const connectDB = async () => {
  try {
    // 添加连接选项
    const options = {
      // 移除已弃用的选项警告
      serverSelectionTimeoutMS: 5000, // 5秒超时
      socketTimeoutMS: 45000, // 45秒socket超时
    };

    await mongoose.connect(MONGODB_URI, options);
    console.log(`📦 Connected to MongoDB: ${MONGODB_URI.replace(/\/\/.*@/, '//***@')}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    console.error('💡 请确保 MongoDB 服务正在运行');
    console.error('💡 检查连接字符串是否正确:', MONGODB_URI.replace(/\/\/.*@/, '//***@'));
    // 不立即退出，让应用继续运行，但会显示错误
    // process.exit(1);
  }
};

// 优雅关闭
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('MongoDB connection closed through app termination');
  process.exit(0);
});
