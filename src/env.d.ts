/// <reference types="vite/client" />

declare module 'uview-plus'

interface WechatCloudQueryResult<T = unknown> {
  data: T[]
}

interface WechatCloudCollection {
  where(query: Record<string, unknown>): WechatCloudCollection
  limit(count: number): WechatCloudCollection
  get(): Promise<WechatCloudQueryResult>
  add(options: { data: Record<string, unknown> }): Promise<{ _id: string }>
  doc(id: string): {
    update(options: { data: Record<string, unknown> }): Promise<unknown>
  }
}

interface WechatCloudDatabase {
  collection(name: string): WechatCloudCollection
}

interface WechatLoginResult {
  code?: string
}

interface WechatSocketTask {
  send(options: { data: string }): void
  close(options?: { code?: number; reason?: string }): void
  onOpen(cb: () => void): void
  onMessage(cb: (evt: { data?: string }) => void): void
  onError(cb: (evt: unknown) => void): void
  onClose(cb: (evt: unknown) => void): void
}

declare const wx:
  | {
      login(options: {
        success: (res: WechatLoginResult) => void
        fail: (err: unknown) => void
      }): void
      connectSocket(options: { url: string }): WechatSocketTask
    }
  | undefined

declare module '*.vue' {
  import { DefineComponent } from 'vue'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/ban-types
  const component: DefineComponent<{}, {}, any>
  export default component
}
