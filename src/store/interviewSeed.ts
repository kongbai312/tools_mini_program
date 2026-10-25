export type InterviewQuestionType = 'choice' | 'qa'

export interface InterviewQuestionSeed {
  id: string
  bankId: string
  sort: number
  title: string
  type: InterviewQuestionType
  options: string[]
  answerText: string
  answerIndex?: number
  analysis: string
  tags: string[]
  imageUrl?: string
  imageUrls?: string[]
}

export interface InterviewBankSeed {
  id: string
  name: string
  description: string
  color: string
  questionCount: number
}
