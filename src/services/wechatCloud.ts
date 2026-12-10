import { ensureLogin } from '@/services/apiClient'

// 兼容垫片：原云开发初始化入口已迁移到自建后端。
// 保留这些导出名以免历史引用报错；实际登录走 apiClient.ensureLogin。

export function getWechatCloud() {
  // 云开发已不再使用；返回 null 让任何遗留调用走降级逻辑。
  return null
}

export function getWechatCloudDatabase() {
  return null
}

// 应用启动时调用：提前发起微信登录，避免首次进入业务页面时等待。
export function initCloudServices() {
  void ensureLogin()
}
