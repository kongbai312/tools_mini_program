import { defineStore } from 'pinia'
import {
  deleteInterviewQuestion,
  deleteInterviewBank,
  deleteInterviewProgress,
  fetchInterviewBanks,
  fetchInterviewProgress,
  fetchInterviewQuestions,
  saveInterviewBanks,
  saveInterviewProgress,
  saveInterviewQuestion,
  updateInterviewQuestion,
  type InterviewQuestionStats,
  type InterviewProgressSnapshot,
} from '@/services/interviewCloud'
import type { InterviewBankSeed, InterviewQuestionSeed, InterviewQuestionType } from './interviewSeed'

export type PracticeMode = 'ordered' | 'random'
export type PracticeScope = 'all' | 'wrong' | 'allWrong'

export interface InterviewBank extends InterviewBankSeed {
  questionCount: number
  updatedAt?: number
}

export interface InterviewQuestion extends InterviewQuestionSeed {
  attempts: number
  correctCount: number
  wrongCount: number
}

export interface BankDraft {
  id: string
  name: string
  description: string
  color: string
}

export interface QuestionDraft {
  id: string
  bankId: string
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

const ACTIVE_BANK_STORAGE_KEY = 'interview_active_bank'
const PROGRESS_STORAGE_KEY = 'interview_progress_map'

interface BankProgressState extends InterviewProgressSnapshot {}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(key)
    if (raw) return JSON.parse(raw) as T
  } catch {
    /* ignore */
  }
  return fallback
}

function saveJson(key: string, value: unknown) {
  uni.setStorageSync(key, JSON.stringify(value))
}

function loadLocalActiveBank(): string {
  return typeof uni.getStorageSync(ACTIVE_BANK_STORAGE_KEY) === 'string' ? uni.getStorageSync(ACTIVE_BANK_STORAGE_KEY) : ''
}

function saveLocalActiveBank(bankId: string) {
  uni.setStorageSync(ACTIVE_BANK_STORAGE_KEY, bankId)
}

function loadLocalProgressMap(): Record<string, BankProgressState> {
  return loadJson<Record<string, BankProgressState>>(PROGRESS_STORAGE_KEY, {})
}

function saveLocalProgressMap(progressMap: Record<string, BankProgressState>) {
  saveJson(PROGRESS_STORAGE_KEY, progressMap)
}

function shuffle<T>(items: T[]) {
  const list = [...items]
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

function normalizeAnswer(text: string) {
  return text.replace(/\s+/g, '').toLowerCase()
}

function isQaAnswerCorrect(expected: string, actual: string) {
  const expectedValue = normalizeAnswer(expected)
  const actualValue = normalizeAnswer(actual)
  if (!expectedValue) return actualValue.length > 0
  return actualValue === expectedValue || actualValue.includes(expectedValue) || expectedValue.includes(actualValue)
}

function buildQuestionView(question: InterviewQuestionSeed, progress: BankProgressState): InterviewQuestion {
  const legacyWrong = progress.wrongIds.includes(question.id)
  const stats = progress.questionStats[question.id]
  return {
    ...question,
    attempts: stats?.attempts ?? (legacyWrong ? 1 : 0),
    correctCount: stats?.correctCount ?? 0,
    wrongCount: stats?.wrongCount ?? (legacyWrong ? 1 : 0),
  }
}

function normalizeDraft(question: QuestionDraft): InterviewQuestionSeed {
  return {
    id: question.id,
    bankId: question.bankId,
    sort: Date.now(),
    title: question.title,
    type: question.type,
    options: question.options.filter((item) => item.trim()),
    answerText: question.answerText,
    answerIndex: typeof question.answerIndex === 'number' ? question.answerIndex : undefined,
    analysis: question.analysis,
    tags: question.tags.filter((item) => item.trim()),
    imageUrl: question.imageUrl || undefined,
    imageUrls: question.imageUrls?.filter((item) => item.trim()),
  }
}

export const useInterviewStore = defineStore('interview', {
  state: () => ({
    banks: [] as InterviewBank[],
    activeBankId: '' as string,
    selectedBankIds: [] as string[],
    questions: [] as InterviewQuestion[],
    questionBankMap: {} as Record<string, InterviewQuestion[]>,
    questionMap: {} as Record<string, InterviewQuestion>,
    bankProgressMap: {} as Record<string, BankProgressState>,
    orderedIds: [] as string[],
    currentIndex: 0,
    practiceMode: 'ordered' as PracticeMode,
    practiceScope: 'all' as PracticeScope,
    selectedQuestionId: '' as string,
    answeredIndex: null as number | null,
    manualAnswer: '' as string,
    feedback: '' as string,
    isCorrect: null as boolean | null,
    wrongIds: [] as string[],
    loading: false,
    syncing: false,
    synced: false,
    lastSyncError: '',
  }),
  getters: {
    activeBank(state): InterviewBank | null {
      return state.banks.find((bank) => bank.id === state.activeBankId) ?? null
    },
    currentQuestion(state): InterviewQuestion | null {
      if (!state.selectedQuestionId) return null
      return state.questionMap[state.selectedQuestionId] ?? null
    },
    currentQuestionIndex(): number {
      return Math.max(this.orderedIds.indexOf(this.selectedQuestionId), 0)
    },
    totalCount(): number {
      return this.practiceQuestions.length
    },
    practiceQuestions(): InterviewQuestion[] {
      if (this.practiceScope === 'allWrong') {
        return this.allWrongQuestions
      }
      const selectedIds = this.selectedBankIds.length ? this.selectedBankIds : (this.activeBankId ? [this.activeBankId] : [])
      if (this.practiceScope === 'wrong') {
        return selectedIds.flatMap((bankId) => this.getWrongQuestionsByBank(bankId))
      }
      return selectedIds.flatMap((bankId) => this.questionBankMap[bankId] || [])
    },
    allWrongQuestions(): InterviewQuestion[] {
      return this.banks.flatMap((bank) => this.getWrongQuestionsByBank(bank.id))
    },
    allWrongCount(): number {
      return this.allWrongQuestions.length
    },
    wrongQuestions(): InterviewQuestion[] {
      return this.selectedBankIds.length > 1
        ? this.selectedBankIds.flatMap((bankId) => this.getWrongQuestionsByBank(bankId))
        : this.wrongIds
        .map((id) => this.questionMap[id])
        .filter((item): item is InterviewQuestion => Boolean(item))
    },
    getWrongQuestionsByBank(): (bankId: string) => InterviewQuestion[] {
      return (bankId: string) => {
        const progress = this.bankProgressMap[bankId] ?? {
          bankId,
          wrongIds: [],
          questionStats: {},
          practiceMode: 'ordered',
          lastQuestionId: null,
          updatedAt: 0,
        }
        const bankQuestionMap = (this.questionBankMap[bankId] || []).reduce<Record<string, InterviewQuestion>>((acc, item) => {
          acc[item.id] = item
          return acc
        }, {})
        return progress.wrongIds
          .map((id) => bankQuestionMap[id] || this.questionMap[id])
          .filter((item): item is InterviewQuestion => Boolean(item))
      }
    },
    getWrongCountByBank(): (bankId: string) => number {
      return (bankId: string) => this.getWrongQuestionsByBank(bankId).length
    },
    masteredCount(): number {
      return Math.max(this.questions.length - this.wrongIds.length, 0)
    },
    progressPercent(): number {
      if (!this.questions.length) return 0
      return Math.round((this.masteredCount / this.questions.length) * 100)
    },
    bankOptions(): { label: string; value: string }[] {
      return this.banks.map((bank) => ({ label: bank.name, value: bank.id }))
    },
  },
  actions: {
    ensureBank(progressMap: Record<string, BankProgressState>) {
      if (!this.activeBankId && this.banks.length) {
        this.activeBankId = this.banks[0].id
      }
      if (this.activeBankId && !progressMap[this.activeBankId]) {
        progressMap[this.activeBankId] = {
          bankId: this.activeBankId,
          wrongIds: [],
          questionStats: {},
          practiceMode: 'ordered',
          lastQuestionId: null,
          updatedAt: 0,
        }
      }
    },
    rebuildIndex() {
      const sourceIds = this.practiceQuestions.map((item) => item.id)
      const ordered = this.practiceMode === 'random' ? shuffle(sourceIds) : sourceIds
      this.orderedIds = ordered
      if (!this.selectedQuestionId || !ordered.includes(this.selectedQuestionId)) {
        this.selectedQuestionId = ordered[0] ?? ''
      }
      this.currentIndex = Math.max(ordered.indexOf(this.selectedQuestionId), 0)
    },
    applyQuestions(seed: InterviewQuestionSeed[], progress: BankProgressState) {
      this.questions = seed.map((question) => buildQuestionView(question, progress))
      this.questionMap = this.questions.reduce<Record<string, InterviewQuestion>>((acc, item) => {
        acc[item.id] = item
        return acc
      }, {})
      if (progress.bankId) {
        this.questionBankMap[progress.bankId] = this.questions
      }
      this.practiceMode = progress.practiceMode
      this.wrongIds = progress.wrongIds.filter((id) => Boolean(this.questionMap[id]))
      this.selectedQuestionId = progress.lastQuestionId && this.questionMap[progress.lastQuestionId] ? progress.lastQuestionId : this.questions[0]?.id ?? ''
      this.answeredIndex = null
      this.manualAnswer = ''
      this.feedback = ''
      this.isCorrect = null
      this.rebuildIndex()
    },
    loadBankProgress(bankId: string): BankProgressState {
      const progress = this.bankProgressMap[bankId]
      if (progress) {
        return { ...progress, questionStats: progress.questionStats || {} }
      }
      return {
        bankId,
        wrongIds: [],
        questionStats: {},
        practiceMode: 'ordered',
        lastQuestionId: null,
        updatedAt: 0,
      }
    },
    persistCurrentProgress() {
      const bankId = this.currentQuestion?.bankId || this.activeBankId
      if (!bankId) return
      const progress = this.loadBankProgress(bankId)
      const payload: BankProgressState = {
        ...progress,
        bankId,
        wrongIds: bankId === this.activeBankId ? [...this.wrongIds] : [...progress.wrongIds],
        practiceMode: this.practiceMode,
        lastQuestionId: this.selectedQuestionId || progress.lastQuestionId,
        updatedAt: Date.now(),
      }
      this.bankProgressMap[bankId] = payload
      saveLocalProgressMap(this.bankProgressMap)
      void this.syncProgress(payload)
    },
    async loadQuestionsForBank(bankId: string) {
      if (this.questionBankMap[bankId]) {
        return this.questionBankMap[bankId]
      }
      const cloudQuestions = await fetchInterviewQuestions(bankId)
      if (!cloudQuestions) throw new Error('题目加载失败')
      const progress = this.loadBankProgress(bankId)
      const list = cloudQuestions.map((question) => buildQuestionView(question, progress))
      this.questionBankMap[bankId] = list
      list.forEach((question) => {
        this.questionMap[question.id] = question
      })
      return list
    },
    async prepareAllBankWrongData() {
      await Promise.all(this.banks.map(async (bank) => {
        try {
          const cloudProgress = await fetchInterviewProgress(bank.id)
          if (cloudProgress) {
            this.bankProgressMap[bank.id] = cloudProgress
          }
          await this.loadQuestionsForBank(bank.id)
        } catch {
          await this.loadQuestionsForBank(bank.id)
        }
      }))
      saveLocalProgressMap(this.bankProgressMap)
      this.rebuildIndex()
    },
    async syncProgress(payload: BankProgressState) {
      if (this.syncing) return false
      this.syncing = true
      this.lastSyncError = ''
      try {
        const ok = await saveInterviewProgress(payload)
        this.synced = ok
        if (!ok) this.lastSyncError = '云端同步失败'
        return ok
      } catch (error) {
        this.lastSyncError = error instanceof Error ? error.message : '云端同步失败'
        return false
      } finally {
        this.syncing = false
      }
    },
    async init() {
      this.loading = true
      this.lastSyncError = ''
      try {
        const cloudBanks = await fetchInterviewBanks()
        if (!cloudBanks) throw new Error('题库加载失败')
        this.banks = cloudBanks as InterviewBank[]

        this.questionBankMap = {}
        this.questionMap = {}
        const savedActiveBank = loadLocalActiveBank()
        this.activeBankId = this.banks.find((bank) => bank.id === savedActiveBank)?.id || this.banks[0]?.id || ''
        this.selectedBankIds = this.activeBankId ? [this.activeBankId] : []
        saveLocalActiveBank(this.activeBankId)

        this.bankProgressMap = {}
        const cloudProgress = this.activeBankId ? await fetchInterviewProgress(this.activeBankId) : null
        if (cloudProgress) {
          this.bankProgressMap[this.activeBankId] = cloudProgress
        }

        const cloudQuestions = this.activeBankId ? await fetchInterviewQuestions(this.activeBankId) : []
        if (!cloudQuestions) throw new Error('题目加载失败')
        const progress = this.loadBankProgress(this.activeBankId)
        this.applyQuestions(cloudQuestions, progress)

        saveLocalProgressMap(this.bankProgressMap)
      } catch (error) {
        this.lastSyncError = error instanceof Error ? error.message : '题库加载失败'
        this.banks = []
        this.activeBankId = ''
        this.selectedBankIds = []
        this.bankProgressMap = {}
        this.questionBankMap = {}
        this.questionMap = {}
        saveLocalActiveBank('')
        this.applyQuestions([], {
          bankId: '',
          wrongIds: [],
          questionStats: {},
          practiceMode: 'ordered',
          lastQuestionId: null,
          updatedAt: 0,
        })
      } finally {
        this.loading = false
      }
    },
    async setActiveBank(bankId: string) {
      if (!this.banks.find((bank) => bank.id === bankId)) return
      this.activeBankId = bankId
      if (!this.selectedBankIds.length) this.selectedBankIds = [bankId]
      saveLocalActiveBank(bankId)
      const cloudProgress = await fetchInterviewProgress(bankId)
      if (cloudProgress) {
        this.bankProgressMap[bankId] = cloudProgress
      }
      const bankQuestions = await this.loadQuestionsForBank(bankId)
      const progress = this.loadBankProgress(bankId)
      this.applyQuestions(bankQuestions, progress)
    },
    setPracticeBankSelection(bankIds: string[]) {
      const validIds = bankIds.filter((bankId, index) => this.banks.some((bank) => bank.id === bankId) && bankIds.indexOf(bankId) === index)
      if (!validIds.length) return false
      this.selectedBankIds = validIds
      this.rebuildIndex()
      return true
    },
    togglePracticeBank(bankId: string) {
      if (!this.banks.some((bank) => bank.id === bankId)) return false
      const selectedIds = this.selectedBankIds.length ? [...this.selectedBankIds] : (this.activeBankId ? [this.activeBankId] : [])
      const index = selectedIds.indexOf(bankId)
      if (index >= 0) {
        if (selectedIds.length === 1) return false
        selectedIds.splice(index, 1)
      } else {
        selectedIds.push(bankId)
      }
      return this.setPracticeBankSelection(selectedIds)
    },
    setPracticeMode(mode: PracticeMode) {
      this.practiceMode = mode
      this.rebuildIndex()
      if (this.practiceScope !== 'allWrong') {
        this.persistCurrentProgress()
      }
    },
    setPracticeScope(scope: PracticeScope) {
      this.practiceScope = scope
      this.rebuildIndex()
    },
    pickQuestion(id: string) {
      if (!this.questionMap[id]) return
      this.selectedQuestionId = id
      this.answeredIndex = null
      this.manualAnswer = ''
      this.feedback = ''
      this.isCorrect = null
      this.currentIndex = Math.max(this.orderedIds.indexOf(id), 0)
      if (this.practiceScope !== 'allWrong') {
        const questionBankId = this.currentQuestion?.bankId || this.activeBankId
        if (questionBankId === this.activeBankId) {
          this.persistCurrentProgress()
        } else if (questionBankId) {
          const progress = this.loadBankProgress(questionBankId)
          const payload = { ...progress, lastQuestionId: id, updatedAt: Date.now() }
          this.bankProgressMap[questionBankId] = payload
          saveLocalProgressMap(this.bankProgressMap)
          void this.syncProgress(payload)
        }
      }
    },
    nextQuestion() {
      if (!this.orderedIds.length || this.currentIndex >= this.orderedIds.length - 1) return
      this.pickQuestion(this.orderedIds[this.currentIndex + 1])
    },
    prevQuestion() {
      if (!this.orderedIds.length || this.currentIndex <= 0) return
      this.pickQuestion(this.orderedIds[this.currentIndex - 1])
    },
    submitAnswer(optionIndex?: number) {
      const current = this.currentQuestion
      if (!current) return false
      const correct = current.type === 'choice'
        ? optionIndex === current.answerIndex
        : isQaAnswerCorrect(current.answerText, this.manualAnswer)
      this.answeredIndex = typeof optionIndex === 'number' ? optionIndex : this.answeredIndex
      this.isCorrect = correct
      this.feedback = correct ? '答对了，继续下一题。' : `正确答案：${current.answerText}`
      const question = this.questionMap[current.id]
      const progress = this.loadBankProgress(current.bankId)
      let nextWrongIds = current.bankId === this.activeBankId ? [...this.wrongIds] : [...progress.wrongIds]
      const stats: InterviewQuestionStats = {
        ...(progress.questionStats[current.id] || {
          attempts: question?.attempts || 0,
          correctCount: question?.correctCount || 0,
          wrongCount: question?.wrongCount || 0,
        }),
        attempts: (progress.questionStats[current.id]?.attempts ?? question?.attempts ?? 0) + 1,
      }
      if (question) {
        question.attempts += 1
        if (correct) {
          question.correctCount += 1
          stats.correctCount += 1
        } else {
          question.wrongCount += 1
          stats.wrongCount += 1
          if (!nextWrongIds.includes(current.id)) nextWrongIds.unshift(current.id)
        }
      }
      const payload: BankProgressState = {
        ...progress,
        bankId: current.bankId,
        wrongIds: nextWrongIds,
        questionStats: { ...progress.questionStats, [current.id]: stats },
        practiceMode: current.bankId === this.activeBankId ? this.practiceMode : progress.practiceMode,
        lastQuestionId: current.id,
        updatedAt: Date.now(),
      }
      this.bankProgressMap[current.bankId] = payload
      if (current.bankId === this.activeBankId) {
        this.wrongIds = nextWrongIds
      }
      saveLocalProgressMap(this.bankProgressMap)
      void this.syncProgress(payload)
      if (this.practiceScope === 'wrong' || this.practiceScope === 'allWrong') {
        this.rebuildIndex()
      }
      return correct
    },
    markCurrentAnswerCorrect() {
      const current = this.currentQuestion
      if (!current || this.isCorrect !== false) return false
      const question = this.questionMap[current.id]
      const progress = this.loadBankProgress(current.bankId)
      const nextWrongIds = [...progress.wrongIds]
      const previousStats = progress.questionStats[current.id] || {
        attempts: question?.attempts || 0,
        correctCount: question?.correctCount || 0,
        wrongCount: question?.wrongCount || 0,
      }
      const stats: InterviewQuestionStats = {
        ...previousStats,
        correctCount: previousStats.correctCount + 1,
        wrongCount: Math.max(previousStats.wrongCount - 1, 0),
      }
      if (question) {
        question.wrongCount = Math.max(question.wrongCount - 1, 0)
        question.correctCount += 1
      }
      const payload: BankProgressState = {
        ...progress,
        bankId: current.bankId,
        wrongIds: nextWrongIds,
        questionStats: { ...progress.questionStats, [current.id]: stats },
        updatedAt: Date.now(),
      }
      this.bankProgressMap[current.bankId] = payload
      if (current.bankId === this.activeBankId) this.wrongIds = nextWrongIds
      this.isCorrect = true
      this.feedback = '已按你的判断标记为答对。'
      saveLocalProgressMap(this.bankProgressMap)
      void this.syncProgress(payload)
      if (this.practiceScope === 'wrong' || this.practiceScope === 'allWrong') this.rebuildIndex()
      return true
    },
    markCurrentAnswerWrong() {
      const current = this.currentQuestion
      if (!current || this.isCorrect !== true) return false
      const question = this.questionMap[current.id]
      const progress = this.loadBankProgress(current.bankId)
      const nextWrongIds = [...progress.wrongIds]
      if (!nextWrongIds.includes(current.id)) nextWrongIds.unshift(current.id)
      const previousStats = progress.questionStats[current.id] || {
        attempts: question?.attempts || 0,
        correctCount: question?.correctCount || 0,
        wrongCount: question?.wrongCount || 0,
      }
      const stats: InterviewQuestionStats = {
        ...previousStats,
        correctCount: Math.max(previousStats.correctCount - 1, 0),
        wrongCount: previousStats.wrongCount + 1,
      }
      if (question) {
        question.correctCount = Math.max(question.correctCount - 1, 0)
        question.wrongCount += 1
      }
      const payload: BankProgressState = {
        ...progress,
        bankId: current.bankId,
        wrongIds: nextWrongIds,
        questionStats: { ...progress.questionStats, [current.id]: stats },
        updatedAt: Date.now(),
      }
      this.bankProgressMap[current.bankId] = payload
      if (current.bankId === this.activeBankId) this.wrongIds = nextWrongIds
      this.isCorrect = false
      this.feedback = '已按你的判断标记为答错。'
      saveLocalProgressMap(this.bankProgressMap)
      void this.syncProgress(payload)
      if (this.practiceScope === 'wrong' || this.practiceScope === 'allWrong') this.rebuildIndex()
      return true
    },
    setManualAnswer(value: string) {
      this.manualAnswer = value
    },
    removeFromWrongBook(questionId: string) {
      const question = this.questionMap[questionId]
        || Object.values(this.questionBankMap).flat().find((item) => item.id === questionId)
      const bankId = question?.bankId || this.activeBankId
      if (!bankId) return
      const progress = this.loadBankProgress(bankId)
      const payload: BankProgressState = {
        ...progress,
        bankId,
        wrongIds: progress.wrongIds.filter((id) => id !== questionId),
        updatedAt: Date.now(),
      }
      this.bankProgressMap[bankId] = payload
      if (bankId === this.activeBankId) {
        this.wrongIds = payload.wrongIds
      }
      saveLocalProgressMap(this.bankProgressMap)
      void this.syncProgress(payload)
      this.rebuildIndex()
    },
    async createBank(draft: BankDraft) {
      const name = draft.name.trim()
      if (this.banks.some((item) => item.name.trim() === name)) {
        throw new Error('该题库已存在')
      }
      const bank: InterviewBank = {
        id: draft.id,
        name,
        description: draft.description,
        color: draft.color,
        questionCount: 0,
      }
      const nextBanks = [bank, ...this.banks.filter((item) => item.id !== bank.id)]
      const saved = await saveInterviewBanks(nextBanks)
      if (!saved) throw new Error('创建题库失败，请检查云端连接')

      this.banks = nextBanks
      this.activeBankId = bank.id
      this.bankProgressMap[bank.id] = this.loadBankProgress(bank.id)
      this.questions = []
      this.questionMap = {}
      this.questionBankMap[bank.id] = []
      saveLocalActiveBank(bank.id)
      saveLocalProgressMap(this.bankProgressMap)
      this.ensureBank(this.bankProgressMap)
      return bank
    },
    async deleteBank(bankId: string) {
      const questions = await this.loadQuestionsForBank(bankId)
      await Promise.all(questions.map((item) => deleteInterviewQuestion(item.id)))
      await Promise.all([
        deleteInterviewBank(bankId),
        deleteInterviewProgress(bankId),
      ])
      this.banks = this.banks.filter((bank) => bank.id !== bankId)
      if (this.activeBankId === bankId) {
        this.activeBankId = this.banks[0]?.id || ''
      }
      this.selectedBankIds = this.selectedBankIds.filter((id) => id !== bankId)
      if (!this.selectedBankIds.length && this.activeBankId) this.selectedBankIds = [this.activeBankId]
      delete this.bankProgressMap[bankId]
      delete this.questionBankMap[bankId]
      saveLocalProgressMap(this.bankProgressMap)
      saveLocalActiveBank(this.activeBankId)
      if (this.activeBankId) {
        await this.setActiveBank(this.activeBankId)
      } else {
        this.questions = []
        this.questionMap = {}
        this.orderedIds = []
        this.selectedQuestionId = ''
      }
    },
    async addQuestion(draft: QuestionDraft) {
      const question = normalizeDraft(draft)
      const view = buildQuestionView(question, this.loadBankProgress(draft.bankId))
      this.questions = [...this.questions, view]
      this.questionMap[question.id] = view
      this.questionBankMap[draft.bankId] = [...(this.questionBankMap[draft.bankId] || []), view]
      const bank = this.banks.find((item) => item.id === draft.bankId)
      if (bank) bank.questionCount += 1
      await saveInterviewQuestion(question)
      await saveInterviewBanks(this.banks)
      this.rebuildIndex()
    },
    async updateQuestion(draft: QuestionDraft) {
      const previous = this.questionMap[draft.id]
      if (!previous) return this.addQuestion(draft)
      const question = normalizeDraft(draft)
      const view = buildQuestionView(question, this.loadBankProgress(draft.bankId))
      this.questions = this.questions.map((item) => (item.id === draft.id ? view : item))
      this.questionMap[draft.id] = view
      this.questionBankMap[draft.bankId] = (this.questionBankMap[draft.bankId] || []).map((item) => (item.id === draft.id ? view : item))
      if (previous.bankId !== draft.bankId) {
        this.questionBankMap[previous.bankId] = (this.questionBankMap[previous.bankId] || []).filter((item) => item.id !== draft.id)
      }
      await updateInterviewQuestion(question)
      this.rebuildIndex()
    },
    async deleteQuestion(questionId: string) {
      const question = this.questionMap[questionId]
      if (!question) return
      const deleted = await deleteInterviewQuestion(questionId)
      if (!deleted) throw new Error('删除题目失败，请检查云端连接')
      this.questions = this.questions.filter((item) => item.id !== questionId)
      delete this.questionMap[questionId]
      this.questionBankMap[question.bankId] = (this.questionBankMap[question.bankId] || []).filter((item) => item.id !== questionId)
      this.wrongIds = this.wrongIds.filter((id) => id !== questionId)
      const bank = this.banks.find((item) => item.id === question.bankId)
      if (bank) bank.questionCount = Math.max(bank.questionCount - 1, 0)
      await saveInterviewBanks(this.banks)
      this.persistCurrentProgress()
      this.rebuildIndex()
    },
  },
})
