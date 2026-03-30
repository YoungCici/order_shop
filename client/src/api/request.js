import axios from 'axios';

// API 基础配置
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const API_TIMEOUT = 10000;
const UPLOAD_TIMEOUT = 30000;

/**
 * 创建 axios 实例
 * @param {Object} options - 配置选项
 * @param {number} options.timeout - 请求超时时间
 * @param {string} options.contentType - 请求内容类型
 * @returns {AxiosInstance} axios 实例
 */
export function createApiInstance({ timeout = API_TIMEOUT, contentType = 'application/json' } = {}) {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout,
    headers: {
      'Content-Type': contentType,
    },
  });

  // 请求拦截器（添加 token）
  instance.interceptors.request.use(
    (config) => {
      console.log(config, '请求拦截器（添加 token）===', localStorage.getItem('token'));
      // 从 localStorage 读取 token，避免循环依赖
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // 响应拦截器
  instance.interceptors.response.use(
    (response) => {
      console.log(response.data, '响应拦截器===');
      return response.data;
    },
    (error) => {
      if (error.response) {
        const { status, data } = error.response;
        
        // // 401 错误：token 过期或无效
        // if (status === 401) {
        //   localStorage.removeItem('token');
        //   // 注意：不要在这里直接跳转，让路由守卫处理
        //   // 这样可以避免在路由守卫中调用 API 时的循环问题
        // }
        
        // 保留原始错误信息，包括 status
        const errorWithStatus = data || error;
        errorWithStatus.status = status;
        errorWithStatus.response = error.response;
        return Promise.reject(errorWithStatus);
      }
      
      // 网络错误或其他错误
      return Promise.reject(error);
    }
  );

  return instance;
}

// 默认 API 实例（用于普通请求）
export const api = createApiInstance();

// 上传 API 实例（超时时间更长，Content-Type 为 multipart/form-data）
export const uploadApi = createApiInstance({
  timeout: UPLOAD_TIMEOUT,
  contentType: 'multipart/form-data',
});
