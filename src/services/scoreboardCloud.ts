import { apiAction, ensureLogin } from '@/services/apiClient'
import { WS_URL } from '@/config/api'
import type { ScoreRoom } from '@/store/scoreboard'

interface ScoreboardResult<T> {
  code: number
  message?: string
  data?: T
}

// 计分器所有操作走自建后端 /api/scoreboard + action。签名与原云版本一致。
export async function callScoreboard<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const result = await apiAction<T>('scoreboard', action, payload)
  if (!result) throw new Error('网络异常，请稍后重试')
  if (result.code !== 0 || result.data === undefined) {
    throw new Error(result.message || '操作失败，请稍后重试')
  }
  return result.data as T
}

// 房间号校验：服务端 join 也要求 6 位数字。
function isValidRoomNo(roomId: string): boolean {
  return /^\d{6}$/.test(roomId)
}

// 用原生 WebSocket 替代云开发 watch：
//   1) 连接后发 join(roomNo + token) 订阅房间；
//   2) 收到 state/update 时把完整房间文档回调给上层（与 watch 语义一致）；
//   3) 断线自动重连，重连成功后主动 getRoom 拉全量补偿，避免漏消息；
//   4) 返回关闭函数，供 store 在退出房间时调用。
export function watchScoreRoom(
  roomId: string,
  onChange: (room: ScoreRoom) => void,
  onError: () => void,
): (() => void) | null {
  if (typeof wx === 'undefined' || !wx.connectSocket || !isValidRoomNo(roomId)) return null

  let socket: any = null
  let closed = false
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null
  let retryCount = 0
  const MAX_RETRY = 8

  const clearTimers = () => {
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null }
  }

  // 重连补偿：重新拉一次房间全量文档覆盖本地状态。
  const resync = async () => {
    try {
      const session = await callScoreboard<{ room: ScoreRoom }>('getRoom', { roomNo: roomId })
      if (session?.room) onChange(session.room)
    } catch {
      // 补偿失败不致命，等待下一次 update 或重连。
    }
  }

  const connect = async () => {
    if (closed) return
    const token = await ensureLogin()
    if (!token) { onError(); return }

    // #ifdef MP-WEIXIN
    socket = wx.connectSocket({ url: WS_URL })
    // #endif

    if (!socket) { onError(); return }

    socket.onOpen(() => {
      retryCount = 0
      socket.send({
        data: JSON.stringify({ type: 'join', roomNo: roomId, token }),
      })
      // 连接成功后主动拉一次全量，保证首屏数据与云开发 watch 一致。
      resync()
      // 心跳保活（小程序 WebSocket 无原生 ping，用应用层空消息代替）。
      if (heartbeatTimer) clearInterval(heartbeatTimer)
      heartbeatTimer = setInterval(() => {
        if (!closed && socket) {
          try { socket.send({ data: JSON.stringify({ type: 'ping' }) }) } catch { /* ignore */ }
        }
      }, 25000)
    })

    socket.onMessage((evt: { data?: string }) => {
      let msg: { type?: string; room?: ScoreRoom; message?: string } | null = null
      try { msg = JSON.parse(String(evt?.data || '')) } catch { return }
      if (!msg) return
      if (msg.type === 'state' || msg.type === 'update') {
        if (msg.room) onChange(msg.room)
      } else if (msg.type === 'error') {
        onError()
      }
    })

    socket.onError(() => {
      onError()
    })

    socket.onClose(() => {
      clearTimers()
      if (closed) return
      // 指数退避重连，上限约 20 秒。
      if (retryCount < MAX_RETRY) {
        const delay = Math.min(1000 * Math.pow(1.5, retryCount), 20000)
        retryCount += 1
        reconnectTimer = setTimeout(connect, delay)
      } else {
        onError()
      }
    })
  }

  connect()

  // 返回关闭函数：退出房间时调用，停止重连并断开连接。
  return () => {
    closed = true
    clearTimers()
    if (socket) {
      try { socket.close({ code: 1000 }) } catch { /* ignore */ }
      socket = null
    }
  }
}
