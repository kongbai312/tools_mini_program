import { apiAction } from '@/services/apiClient'
import type { IncomeRecord } from '@/utils/incomeCore'

export interface IncomeCloudSnapshot {
  records: IncomeRecord[]
  updatedAt: number
}

// 收入快照：从自建后端 /api/income 读取。签名与原云版本保持一致。
export async function fetchIncomeCloudSnapshot(): Promise<IncomeCloudSnapshot | null> {
  const result = await apiAction<IncomeCloudSnapshot>('income', 'fetch')
  return result?.code === 0 && result.data ? result.data : null
}

export async function saveIncomeCloudSnapshot(
  records: IncomeRecord[],
  updatedAt = Date.now(),
): Promise<boolean> {
  const result = await apiAction<{ saved: boolean }>('income', 'save', { records, updatedAt })
  return Boolean(result?.code === 0 && result.data?.saved)
}
