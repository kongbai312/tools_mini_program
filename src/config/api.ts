// 自建后端 API 配置。
//
// 正式环境（已生效）：备案域名 + HTTPS
//   接口：https://api.swhite.work/api/xxx  →  Nginx 443 反代到本机 3000 端口
//   实时：wss://api.swhite.work/ws（WebSocket）
//   证书：Let's Encrypt，2027-03-10 到期，服务器上 cron 每天自动续期
//
// 开发联调备用（直连公网 IP）：仅本地调试用，需在微信开发者工具勾选
//   「不校验合法域名...」，真机需打开「开发调试」开关。正式版勿用。

// 当前生效：正式域名。
export const API_BASE_URL = 'https://api.swhite.work'
export const WS_URL = 'wss://api.swhite.work/ws'

// 备用：直连公网 IP（3000 端口）。端口一旦关闭即失效。
export const API_BASE_URL_DEV = 'http://106.53.62.13:3000'
export const WS_URL_DEV = 'ws://106.53.62.13:3000/ws'

// 是否在非微信环境（H5）启用 API。false 时所有 service 走本地降级逻辑。
export const API_ENABLED = true

// 登录请求 / 本地缓存 key。
export const TOKEN_STORAGE_KEY = 'sgx_api_token'
