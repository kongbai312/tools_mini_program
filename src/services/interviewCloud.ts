import { apiRequest } from '@/services/apiClient'
import type {
  InterviewBankSeed,
  InterviewQuestionSeed,
} from '@/store/interviewSeed'

export interface InterviewBankDoc extends InterviewBankSeed {
  _id: string
  schemaVersion?: number
}

export interface InterviewQuestionDoc extends InterviewQuestionSeed {
  _id: string
  schemaVersion?: number
}

export interface InterviewQuestionStats {
  attempts: number
  correctCount: number
  wrongCount: number
}

export interface InterviewProgressSnapshot {
  bankId: string
  wrongIds: string[]
  questionStats: Record<string, InterviewQuestionStats>
  practiceMode: 'ordered' | 'random'
  lastQuestionId: string | null
  updatedAt: number
}

// 题库接口：全部走自建后端。后端已做数据 normalize 与 openid 隔离，
// 这里只负责发起请求并透传结果，导出函数签名保持不变。

export async function fetchInterviewBanks(): Promise<InterviewBankSeed[] | null> {
  return apiRequest<InterviewBankSeed[]>('GET', '/api/interview/banks')
}

export async function saveInterviewBanks(seed: InterviewBankSeed[]): Promise<boolean> {
  const result = await apiRequest<{ saved: boolean }>('POST', '/api/interview/banks', { banks: seed })
  return Boolean(result?.saved)
}

export async function deleteInterviewBank(bankId: string): Promise<boolean> {
  const result = await apiRequest<{ deleted: boolean }>('DELETE', '/api/interview/banks/' + encodeURIComponent(bankId))
  return Boolean(result?.deleted)
}

export async function fetchInterviewQuestions(bankId?: string): Promise<InterviewQuestionSeed[] | null> {
  const query = bankId ? '?bankId=' + encodeURIComponent(bankId) : ''
  return apiRequest<InterviewQuestionSeed[]>('GET', '/api/interview/questions' + query)
}

export async function saveInterviewQuestion(question: InterviewQuestionSeed): Promise<boolean> {
  const result = await apiRequest<{ saved: boolean }>('POST', '/api/interview/questions', { question })
  return Boolean(result?.saved)
}

export async function updateInterviewQuestion(question: InterviewQuestionSeed): Promise<boolean> {
  return saveInterviewQuestion(question)
}

export async function deleteInterviewQuestion(questionId: string): Promise<boolean> {
  const result = await apiRequest<{ deleted: boolean }>('DELETE', '/api/interview/questions/' + encodeURIComponent(questionId))
  return Boolean(result?.deleted)
}

export async function deleteInterviewProgress(bankId: string): Promise<boolean> {
  const result = await apiRequest<{ deleted: boolean }>(
    'DELETE', '/api/interview/progress?bankId=' + encodeURIComponent(bankId),
  )
  return Boolean(result?.deleted)
}

export async function fetchInterviewProgress(bankId: string): Promise<InterviewProgressSnapshot | null> {
  return apiRequest<InterviewProgressSnapshot>(
    'GET', '/api/interview/progress?bankId=' + encodeURIComponent(bankId),
  )
}

export async function saveInterviewProgress(progress: InterviewProgressSnapshot): Promise<boolean> {
  const result = await apiRequest<{ saved: boolean }>('POST', '/api/interview/progress', { progress })
  return Boolean(result?.saved)
}
