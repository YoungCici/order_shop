import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDB } from '../config/database.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vue3-node';

const fixUserIndex = async () => {
  try {
    console.log('🔧 开始修复用户索引...');
    
    // 连接数据库
    await mongoose.connect(MONGODB_URI);
    console.log('✅ 数据库连接成功');
    
    // 获取 User 集合
    const db = mongoose.connection.db;
    const collection = db.collection('users');
    
    // 获取所有索引
    const indexes = await collection.indexes();
    console.log('📋 当前索引:', JSON.stringify(indexes, null, 2));
    
    // 检查并删除 email 索引
    const emailIndex = indexes.find(index => {
      const keys = Object.keys(index.key || {});
      return keys.includes('email');
    });
    
    if (emailIndex) {
      console.log('🗑️  发现 email 索引，准备删除...');
      try {
        // 尝试删除 email_1 索引
        await collection.dropIndex('email_1');
        console.log('✅ email_1 索引已删除');
      } catch (error) {
        if (error.code === 27) {
          // 索引不存在，忽略
          console.log('ℹ️  email_1 索引不存在');
        } else {
          // 尝试删除 email 索引（如果名称不同）
          const indexName = emailIndex.name || 'email_1';
          try {
            await collection.dropIndex(indexName);
            console.log(`✅ ${indexName} 索引已删除`);
          } catch (e) {
            console.log('⚠️  无法删除索引，可能需要手动删除');
          }
        }
      }
    } else {
      console.log('ℹ️  未发现 email 索引');
    }
    
    // 确保 phone 索引存在
    const phoneIndex = indexes.find(index => {
      const keys = Object.keys(index.key || {});
      return keys.includes('phone');
    });
    
    if (!phoneIndex) {
      console.log('📝 创建 phone 索引...');
      await collection.createIndex({ phone: 1 }, { unique: true });
      console.log('✅ phone 索引已创建');
    } else {
      console.log('✅ phone 索引已存在');
    }
    
    // 重新获取索引确认
    const finalIndexes = await collection.indexes();
    console.log('📋 最终索引:', JSON.stringify(finalIndexes, null, 2));
    
    console.log('🎉 修复完成！');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ 修复失败:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

// 运行修复
fixUserIndex();
