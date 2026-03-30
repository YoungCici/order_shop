/**
 * 数据库连接自检（原角色种子已移除）。
 * 用法：在 server 目录执行   node scripts/seedSystem.js
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDB } from '../config/database.js';

dotenv.config();

async function main() {
  await connectDB();
  console.log('seedSystem：已连接数据库，未写入角色/权限相关数据。');
  await mongoose.disconnect();
  console.log('seedSystem 完成');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
