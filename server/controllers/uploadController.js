import { getFileUrl } from '../utils/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 上传图片
export const uploadImage = async (ctx) => {
  try {
    const file = ctx.file;

    if (!file) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请选择要上传的图片',
      };
      return;
    }

    // 返回文件信息
    ctx.body = {
      success: true,
      message: '上传成功',
      data: {
        filename: file.filename,
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        url: getFileUrl(file.filename),
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '上传失败',
    };
  }
};
