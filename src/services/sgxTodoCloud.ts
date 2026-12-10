import { apiRequest } from '@/services/apiClient'
import type { TodoItem } from '@/store/shiguangxu'

export interface SgxTodoCloudSnapshot {
  todos: TodoItem[]
  updatedAt: number
}

// 时光序待办：从自建后端 /api/todos 读写。openid 由后端从 JWT 解析，前端不再传。
// 导出函数签名与原云版本完全一致，store 层无需改动。
export async function fetchSgxTodoCloudSnapshot(): Promise<SgxTodoCloudSnapshot | null> {
  return apiRequest<SgxTodoCloudSnapshot>('GET', '/api/todos')
}

export async function saveSgxTodoCloudSnapshot(
  todos: TodoItem[],
  updatedAt = Date.now(),
): Promise<boolean> {
  const result = await apiRequest<{ saved: boolean }>('POST', '/api/todos', { todos, updatedAt })
  return Boolean(result?.saved)
}
