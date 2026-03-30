import { createApp } from 'vue'
import App from './App.vue'
//导入Pinia的createPinia方法,用于创建Pinia实例(状态管理库)
import { createPinia } from 'pinia'

//从 pinia-plugin-persistedstate 模块中导入 piniaPluginPersistedstate
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

import router from './router'

//整体导入 ElementPlus 组件库
import ElementPlus from 'element-plus' //导入 ElementPlus 组件库的所有模块和功能 
import 'element-plus/dist/index.css' //导入 ElementPlus 组件库所需的全局 CSS 样式

//创建一个Pinia实例,用于在应用中集中管理状态(store)
const pinia = createPinia()

//将插件添加到 pinia 实例上
pinia.use(piniaPluginPersistedstate)

const app = createApp(App)
app.use(pinia) //将Pinia实例注册到Vue应用中
app.use(router)
app.use(ElementPlus) //将 ElementPlus 插件注册到 Vue 应用中

// 初始化用户store
import { useUserStore } from './store/user.js';
const userStore = useUserStore();
userStore.init();

app.mount('#app')
