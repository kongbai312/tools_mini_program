import { API_BASE_URL, API_ENABLED, TOKEN_STORAGE_KEY } from '@/config/api'

// 统一 HTTP 客户端：自动带 JWT、401 时重新 wx.login 续期后重试一次。
// 响应约定：{ code, message?, data? }，code === 0 表示成功，40101 表示登录失效。
// 非微信环境或 API_ENABLED=false 时，request 返回 null，由调用方降级。

const CODE_OK = 0
const CODE_UNAUTHORIZED = 40101

let cachedToken = ''
let loginPromise: Promise<string> | null = null

function isWechat(): boolean {
  return typeof wx !== 'undefined' && typeof wx.login === 'function'
}

function readCachedToken(): string {
  if (cachedToken) return cachedToken
  try {
    cachedToken = String(uni.getStorageSync(TOKEN_STORAGE_KEY) || '')
  } catch {
    cachedToken = ''
  }
  return cachedToken
}

// 微信登录：wx.login 拿 code → 后端 /api/login 换 token。并发调用合并为一次。
export function ensureLogin(force = false): Promise<string> {
  if (!isWechat()) return Promise.resolve('')
  if (!force && readCachedToken()) return Promise.resolve(cachedToken)
  if (loginPromise) return loginPromise

  loginPromise = new Promise<string>((resolve) => {
    // isWechat() 已确认 wx.login 存在，此处用局部引用帮助 TS 收窄类型。
    const wechat = wx
    if (!wechat || typeof wechat.login !== 'function') {
      loginPromise = null
      resolve('')
      return
    }
    wechat.login({
      success(loginRes) {
        const code = loginRes?.code
        if (!code) {
          loginPromise = null
          resolve('')
          return
        }
        uni.request({
          url: API_BASE_URL + '/api/login',
          method: 'POST',
          header: { 'Content-Type': 'application/json' },
          data: { code },
          success(resp) {
            const body = resp?.data as RawResult<{ token?: string }> | undefined
            const token = body?.code === CODE_OK ? body?.data?.token : ''
            if (token) {
              cachedToken = token
              try { uni.setStorageSync(TOKEN_STORAGE_KEY, token) } catch { /* ignore */ }
            }
            loginPromise = null
            resolve(token || '')
          },
          fail() {
            loginPromise = null
            resolve('')
          },
        })
      },
      fail() {
        loginPromise = null
        resolve('')
      },
    })
  })
  return loginPromise
}

interface RawResult<T> {
  code: number
  message?: string
  data?: T
}

// 发起一次带鉴权的请求（内部函数，不自动重试）。
// 4xx/5xx 的响应体同样带 code/message，需要交回调用方展示具体业务错误。
function doRequest<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  data?: Record<string, unknown>,
  token = '',
): Promise<RawResult<T> | null> {
  return new Promise((resolve) => {
    const header: Record<string, string> = { 'Content-Type': 'application/json' }
    if (token) header.Authorization = 'Bearer ' + token
    uni.request({
      url: API_BASE_URL + path,
      method,
      header,
      data: data || undefined,
      success(resp) {
        const status = (resp as { statusCode?: number }).statusCode || 0
        const body = resp?.data as RawResult<T> | undefined
        if (body && typeof body.code === 'number') {
          resolve(body)
          return
        }
        // 网关/代理返回的非标准响应：兜底成可识别的错误码。
        if (status === 401) {
          resolve({ code: CODE_UNAUTHORIZED, message: '登录已过期，请重新登录' })
          return
        }
        resolve(null)
      },
      fail() {
        resolve(null)
      },
    })
  })
}

// 对外统一请求：带 token；遇到 40101 强制重登后再试一次；失败返回 null。
export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  data?: Record<string, unknown>,
): Promise<T | null> {
  if (!API_ENABLED || !isWechat()) return null

  let token = await ensureLogin()
  if (!token) return null

  let result = await doRequest<T>(method, path, data, token)
  if (result?.code === CODE_UNAUTHORIZED) {
    token = await ensureLogin(true)
    if (!token) return null
    result = await doRequest<T>(method, path, data, token)
  }

  if (!result || result.code !== CODE_OK || result.data === undefined) return null
  return result.data as T
}

// scoreboard / income 云函数移植后统一走 POST /api/<name> + action。
// 返回完整响应体，便于调用方读取 code / message 做精确处理。
export async function apiAction<T>(
  name: 'scoreboard' | 'income',
  action: string,
  payload: Record<string, unknown> = {},
): Promise<RawResult<T> | null> {
  if (!API_ENABLED || !isWechat()) return null

  let token = await ensureLogin()
  if (!token) return null

  const body = { action, ...payload }
  let result = await doRequest<T>('POST', '/api/' + name, body, token)
  if (result?.code === CODE_UNAUTHORIZED) {
    token = await ensureLogin(true)
    if (!token) return null
    result = await doRequest<T>('POST', '/api/' + name, body, token)
  }
  return result
}

// 校验当前 token 是否有效（小程序启动时调用）。
export async function checkAuth(): Promise<boolean> {
  if (!API_ENABLED || !isWechat()) return false
  const token = await ensureLogin()
  if (!token) return false
  const result = await doRequest<{ valid: boolean }>('POST', '/api/auth/check', {}, token)
  return result?.code === CODE_OK
}
