import { createSSRApp } from "vue";
import App from "./App.vue";
import uviewPlus from "uview-plus";
import { createPinia } from "pinia";
import { initCloudServices } from "@/services/wechatCloud";

// UniApp 应用入口：集中初始化后端登录、Pinia 和 uview-plus。
export function createApp() {
  // 提前发起微信登录换取 token，避免首次进入业务页面时等待。
  initCloudServices();
  const app = createSSRApp(App);
  app.use(createPinia());
  app.use(uviewPlus);
  return {
    app,
  };
}
