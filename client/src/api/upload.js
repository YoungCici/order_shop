import { uploadApi as uploadApiInstance } from './request.js';

// 上传API
export const uploadApi = {
  /**
   * 上传图片
   * @param {File} file - 要上传的文件
   * @returns {Promise} 上传结果
   */
  uploadImage(file) {
    const formData = new FormData();
    formData.append('file', file);
    return uploadApiInstance.post('/upload/image', formData);
  },
};

export default uploadApi;
