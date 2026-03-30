import mongoose from 'mongoose';
import User from '../models/User.js';

/**
 * 迁移脚本：删除旧的 email 索引
 * 运行方式：node server/utils/migrateUser.js
 */
export const migrateUserIndex = async () => {
  try {
    console.log('开始迁移用户索引...');
    
    // 获取 User 集合
    const collection = User.collection;
    
    // 获取所有索引
    const indexes = await collection.indexes();
    console.log('当前索引:', indexes);
    
    // 检查是否存在 email 索引
    const emailIndex = indexes.find(index => index.key && index.key.email);
    
    if (emailIndex) {
      console.log('发现 email 索引，准备删除...');
      // 删除 email 索引
      await collection.dropIndex('email_1');
      console.log('✅ email 索引已删除');
    } else {
      console.log('未发现 email 索引');
    }
    
    // 确保 phone 索引存在
    const phoneIndex = indexes.find(index => index.key && index.key.phone);
    if (!phoneIndex) {
      console.log('创建 phone 索引...');
      await collection.createIndex({ phone: 1 }, { unique: true });
      console.log('✅ phone 索引已创建');
    } else {
      console.log('phone 索引已存在');
    }
    
    console.log('迁移完成！');
    process.exit(0);
  } catch (error) {
    console.error('迁移失败:', error);
    process.exit(1);
  }
};

// 如果直接运行此文件
if (import.meta.url === `file://${process.argv[1]}`) {
  import('../config/database.js').then(({ connectDB }) => {
    connectDB().then(() => {
      migrateUserIndex();
    });
  });
}
