<script setup>
import { ref, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { getPostLoginPath, isSafeLoginRedirect } from '@/utils/authRouting.js';
import { ElMessage } from 'element-plus';
import { User, Lock } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/user.js';
import userApi from '@/api/user.js';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

// 表单数据
const formData = reactive({
  phone: '',
  password: '',
  code: '',
  loginType: 'password', // 'password' 或 'code'
});

// 表单验证规则
const formRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
  password: [
    { 
      required: true, 
      message: '请输入密码', 
      trigger: 'blur',
      validator: (rule, value, callback) => {
        if (formData.loginType === 'password' && !value) {
          callback(new Error('请输入密码'));
        } else {
          callback();
        }
      }
    },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
  ],
  code: [
    { 
      required: true, 
      message: '请输入验证码', 
      trigger: 'blur',
      validator: (rule, value, callback) => {
        if (formData.loginType === 'code' && !value) {
          callback(new Error('请输入验证码'));
        } else {
          callback();
        }
      }
    },
    { pattern: /^\d{6}$/, message: '验证码为6位数字', trigger: 'blur' },
  ],
};

const formRef = ref(null);
const loading = ref(false);
const codeLoading = ref(false);
const countdown = ref(0);

// 倒计时
let countdownTimer = null;

// 发送验证码
const sendCode = async () => {
  // 先验证手机号
  try {
    await formRef.value.validateField('phone');
  } catch {
    ElMessage.warning('请先输入正确的手机号');
    return;
  }

  if (!formData.phone) {
    ElMessage.warning('请先输入手机号');
    return;
  }

  codeLoading.value = true;
  try {
    const response = await userApi.sendSmsCode(formData.phone);
    if (response.success) {
      ElMessage.success(response.message || '验证码已发送');
      
      // 开发环境显示验证码
      if (response.code) {
        console.log('验证码:', response.code);
        // ElMessage.info(`开发环境验证码: ${response.code}`);
      }

      // 开始倒计时
      countdown.value = 60;
      countdownTimer = setInterval(() => {
        countdown.value--;
        if (countdown.value <= 0) {
          clearInterval(countdownTimer);
        }
      }, 1000);
    } else {
      ElMessage.error(response.message || '发送验证码失败');
    }
  } catch (error) {
    console.error('发送验证码失败:', error);
    ElMessage.error(error.message || '发送验证码失败');
  } finally {
    codeLoading.value = false;
  }
};

// 提交登录
const handleLogin = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();
    loading.value = true;

    const result = await userStore.login(
      formData.phone,
      formData.password,
      formData.code,
      formData.loginType
    );

    if (result.success) {
      ElMessage.success(result.message || '登录成功');
      const q = route.query.redirect;
      if (typeof q === 'string' && isSafeLoginRedirect(q)) {
        router.push(q);
      } else {
        router.push(getPostLoginPath(userStore.roleCodes));
      }
    } else {
      ElMessage.error(result.message || '登录失败');
    }
  } catch (error) {
    console.error('登录失败:', error);
    ElMessage.error('登录失败，请检查网络连接');
  } finally {
    loading.value = false;
  }
};

// 跳转到注册页
const goToRegister = () => {
  router.push('/register');
};
</script>

<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h2 class="login-title">用户登录</h2>
        <p class="login-subtitle">欢迎回来，请登录您的账户</p>
      </div>

      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="0"
        class="login-form"
      >
        <el-form-item prop="phone">
          <el-input
            v-model="formData.phone"
            placeholder="请输入手机号"
            size="large"
            clearable
            maxlength="11"
          >
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 登录方式切换 -->
        <el-form-item>
          <el-radio-group v-model="formData.loginType" @change="formRef?.clearValidate()">
            <el-radio value="password">密码登录</el-radio>
            <el-radio value="code">验证码登录</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 密码登录 -->
        <el-form-item v-if="formData.loginType === 'password'" prop="password">
          <el-input
            v-model="formData.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 验证码登录 -->
        <el-form-item v-if="formData.loginType === 'code'" prop="code">
          <div style="display: flex; gap: 12px;">
            <el-input
              v-model="formData.code"
              placeholder="请输入验证码"
              size="large"
              maxlength="6"
              style="flex: 1"
              @keyup.enter="handleLogin"
            >
              <template #prefix>
                <el-icon><Lock /></el-icon>
              </template>
            </el-input>
            <el-button
              :disabled="countdown > 0 || codeLoading"
              :loading="codeLoading"
              @click="sendCode"
              size="large"
            >
              {{ countdown > 0 ? `${countdown}秒后重试` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            @click="handleLogin"
            class="login-button"
            style="width: 100%"
          >
            {{ loading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-footer">
        <span>还没有账号？</span>
        <el-link type="primary" @click="goToRegister">立即注册</el-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-box {
  width: 100%;
  max-width: 400px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-title {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin: 0 0 8px 0;
}

.login-subtitle {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

.login-form {
  margin-top: 32px;
}

.login-button {
  margin-top: 8px;
}

.login-footer {
  text-align: center;
  margin-top: 24px;
  font-size: 14px;
  color: #606266;
}

.login-footer .el-link {
  margin-left: 8px;
}

/* 响应式设计 */
@media (max-width: 480px) {
  .login-box {
    padding: 24px;
  }

  .login-title {
    font-size: 24px;
  }
}
</style>
