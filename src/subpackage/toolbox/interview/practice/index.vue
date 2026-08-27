<template>
  <view class="page">
    <PageHeader title="刷题" tone="soft" />
    <scroll-view class="scroll" scroll-y>
      <block v-if="!started">
        <view class="setup-hero">
          <text class="setup-kicker">Ready Check</text>
          <text class="setup-title">开始前先定范围</text>
          <text class="setup-sub">选择题库、练习范围和刷题模式，准备好后再进入答题。</text>
        </view>

        <view class="setup-card">
          <view class="section-head">
            <text class="section-title">选择题库</text>
            <text class="section-hint">{{ store.banks.length }} 个可选</text>
          </view>
          <view class="bank-options">
            <view
              v-for="item in store.banks"
              :key="item.id"
              class="bank-option"
              :class="{ active: item.id === store.activeBankId }"
              @tap="switchBank(item.id)"
            >
              <view class="bank-mark" :style="{ background: item.color }">
                <text class="bank-mark-text">{{ item.name.slice(0, 1) }}</text>
              </view>
              <view class="bank-copy">
                <text class="bank-name">{{ item.name }}</text>
                <text class="bank-desc">{{ item.description }}</text>
              </view>
              <text class="bank-count">{{ item.questionCount }} 题</text>
            </view>
          </view>
        </view>

        <view class="setup-card">
          <view class="section-head">
            <text class="section-title">练习范围</text>
            <text class="section-hint">{{ scopeText }}</text>
          </view>
          <view class="scope-options">
            <view class="scope-option" :class="{ active: scope === 'all' }" @tap="setScope('all')">
              <view class="scope-icon scope-icon--all">
                <text class="scope-icon-text">全</text>
              </view>
              <view class="scope-copy">
                <text class="scope-title">全部题目</text>
                <text class="scope-sub">从当前题库完整复习</text>
              </view>
              <text class="scope-count">{{ store.questions.length }} 题</text>
            </view>
            <view class="scope-option" :class="{ active: scope === 'wrong' }" @tap="setScope('wrong')">
              <view class="scope-icon scope-icon--wrong">
                <text class="scope-icon-text">错</text>
              </view>
              <view class="scope-copy">
                <text class="scope-title">错题本</text>
              <text class="scope-sub">只练当前题库做错的题</text>
              </view>
              <text class="scope-count">{{ store.wrongQuestions.length }} 题</text>
            </view>
            <view class="scope-option" :class="{ active: scope === 'allWrong' }" @tap="setScope('allWrong')">
              <view class="scope-icon scope-icon--wrong">
                <text class="scope-icon-text">总</text>
              </view>
              <view class="scope-copy">
                <text class="scope-title">全部错题</text>
                <text class="scope-sub">整合所有题库的错题一起练</text>
              </view>
              <text class="scope-count">{{ store.allWrongCount }} 题</text>
            </view>
          </view>
        </view>

        <view class="setup-card">
          <view class="section-head">
            <text class="section-title">刷题模式</text>
            <text class="section-hint">{{ modeText }}</text>
          </view>
          <view class="mode-options">
            <view class="mode-option" :class="{ active: mode === 'ordered' }" @tap="setMode('ordered')">
              <text class="mode-icon">1</text>
              <view class="mode-copy">
                <text class="mode-title">顺序刷题</text>
                <text class="mode-sub">按题目顺序推进，适合系统复习</text>
              </view>
            </view>
            <view class="mode-option" :class="{ active: mode === 'random' }" @tap="setMode('random')">
              <text class="mode-icon">R</text>
              <view class="mode-copy">
                <text class="mode-title">随机刷题</text>
                <text class="mode-sub">打乱题目顺序，适合查漏补缺</text>
              </view>
            </view>
          </view>
        </view>

        <view class="start-panel">
          <view class="start-info">
            <text class="start-title">{{ practiceTitle }}</text>
            <text class="start-sub">{{ store.totalCount }} 道题 · {{ scopeText }} · {{ modeText }}</text>
          </view>
          <view class="start-btn" :class="{ disabled: !current }" @tap="startPractice">
            <text class="start-btn-text">开始刷题</text>
          </view>
        </view>
      </block>

      <block v-else>
        <view class="session-bar">
          <view class="session-copy">
            <text class="session-title">{{ practiceTitle }}</text>
            <text class="session-sub">{{ scopeText }} · {{ modeText }} · 第 {{ store.currentQuestionIndex + 1 }} / {{ store.totalCount }} 题</text>
          </view>
          <view class="change-btn" @tap="backToSetup">换题库</view>
        </view>

        <view class="card" v-if="current">
          <view class="question-top">
            <text class="index">Question {{ store.currentQuestionIndex + 1 }}</text>
            <text class="question-type">{{ current.type === 'choice' ? '选择题' : '问答题' }}</text>
          </view>
          <text class="title">{{ current.title }}</text>
          <view class="tags" v-if="current.tags.length">
            <text class="tag" v-for="tag in current.tags" :key="tag">{{ tag }}</text>
          </view>

          <view v-if="current.type === 'choice'" class="options">
            <view
              class="option"
              v-for="(option, index) in current.options"
              :key="index"
              @tap="selectOption(index)"
              :class="{ selected: selected === index }"
            >
              <text class="badge">{{ labels[index] }}</text>
              <text class="option-text">{{ option }}</text>
            </view>
          </view>

          <view v-else class="qa-box">
            <textarea v-model="answerText" class="answer" placeholder="输入你的答案" placeholder-class="ph" />
          </view>

          <view class="actions">
            <view class="btn ghost" @tap="prevQuestion">上一题</view>
            <view class="btn primary" @tap="submit">提交</view>
            <view class="btn ghost" @tap="nextQuestion">下一题</view>
          </view>

          <view v-if="store.feedback" class="feedback" :class="{ wrong: store.isCorrect === false }">
            <text class="feedback-title">{{ store.isCorrect ? '答对了' : '答错了' }}</text>
            <text class="feedback-text">{{ store.feedback }}</text>
          </view>
        </view>
      </block>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore, type PracticeMode, type PracticeScope } from '@/store/interview'

const store = useInterviewStore()
const started = ref(false)
const selected = ref<number | null>(null)
const answerText = ref('')
const routeScope = ref<PracticeScope>('all')
const routeQuestionId = ref('')
const routeBankId = ref('')

const current = computed(() => store.currentQuestion)
const activeBank = computed(() => store.activeBank)
const mode = computed(() => store.practiceMode)
const scope = computed(() => store.practiceScope)
const modeText = computed(() => (mode.value === 'ordered' ? '顺序刷题' : '随机刷题'))
const scopeText = computed(() => {
  if (scope.value === 'allWrong') return '全部错题'
  return scope.value === 'all' ? '全部题目' : '错题本'
})
const practiceTitle = computed(() => (scope.value === 'allWrong' ? '全部题库错题' : activeBank.value?.name || '请选择题库'))
const labels = ['A', 'B', 'C', 'D']

onLoad((query = {}) => {
  routeScope.value = query.scope === 'allWrong' ? 'allWrong' : query.scope === 'wrong' ? 'wrong' : 'all'
  routeQuestionId.value = typeof query.questionId === 'string' ? query.questionId : ''
  routeBankId.value = typeof query.bankId === 'string' ? query.bankId : ''
})

onShow(() => {
  started.value = false
  void initializePractice()
})

function setMode(value: PracticeMode) {
  store.setPracticeMode(value)
}

function setScope(value: PracticeScope) {
  store.setPracticeScope(value)
}

async function switchBank(bankId: string) {
  await store.setActiveBank(bankId)
  resetLocalAnswer()
}

function resetLocalAnswer() {
  selected.value = null
  answerText.value = ''
}

function startPractice() {
  if (!current.value) {
    uni.showToast({ title: scope.value === 'all' ? '当前题库没有题目' : '暂无可练错题', icon: 'none' })
    return
  }
  if (store.selectedQuestionId) {
    store.pickQuestion(store.selectedQuestionId)
  }
  resetLocalAnswer()
  started.value = true
}

async function initializePractice() {
  await store.init()
  await store.prepareAllBankWrongData()
  if (routeBankId.value && routeBankId.value !== store.activeBankId) {
    await store.setActiveBank(routeBankId.value)
    await store.prepareAllBankWrongData()
  }
  store.setPracticeScope(routeScope.value)
  if (routeQuestionId.value && scope.value === 'wrong') {
    store.pickQuestion(routeQuestionId.value)
  }
}

function backToSetup() {
  resetLocalAnswer()
  started.value = false
}

function selectOption(index: number) {
  selected.value = index
}

function prevQuestion() {
  store.prevQuestion()
  resetLocalAnswer()
}

function nextQuestion() {
  store.nextQuestion()
  resetLocalAnswer()
}

function submit() {
  if (!current.value) return
  if (current.value.type === 'choice') {
    if (selected.value === null) {
      uni.showToast({ title: '先选一个答案', icon: 'none' })
      return
    }
    store.submitAnswer(selected.value)
    return
  }
  store.setManualAnswer(answerText.value)
  store.submitAnswer()
}
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 86% 12%, rgba(20, 184, 166, 0.16) 0, rgba(20, 184, 166, 0) 180rpx),
    linear-gradient(180deg, #f4f1ff 0%, #f8fafc 38%, #fff8ed 100%);
}

.scroll {
  height: calc(100vh - 88rpx);
  padding: 0 28rpx 40rpx;
  box-sizing: border-box;
}

.setup-hero {
  margin-top: 12rpx;
  padding: 30rpx;
  border-radius: 34rpx;
  background: linear-gradient(135deg, #172554 0%, #0f766e 72%, #f59e0b 140%);
  box-shadow: 0 22rpx 46rpx rgba(15, 23, 42, 0.16);
}

.setup-kicker {
  display: block;
  font-size: 20rpx;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.62);
}

.setup-title {
  display: block;
  margin-top: 10rpx;
  font-size: 42rpx;
  line-height: 1.15;
  color: #fff;
  font-weight: 800;
}

.setup-sub {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.78);
}

.setup-card {
  margin-top: 18rpx;
  padding: 24rpx;
  border-radius: 30rpx;
  background: rgba(255, 255, 255, 0.92);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 14rpx 34rpx rgba(15, 23, 42, 0.07);
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20rpx;
}

.section-title {
  font-size: 29rpx;
  line-height: 1.2;
  color: #172554;
  font-weight: 800;
}

.section-hint {
  font-size: 22rpx;
  color: #64748b;
}

.bank-options,
.mode-options {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 18rpx;
}

.bank-option,
.mode-option {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 18rpx;
  border-radius: 24rpx;
  background: #f8fafc;
  border: 2rpx solid transparent;
}

.bank-option.active,
.mode-option.active {
  background: #eff6ff;
  border-color: #2563eb;
}

.bank-mark {
  width: 72rpx;
  height: 72rpx;
  border-radius: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 8rpx 18rpx rgba(15, 23, 42, 0.12);
}

.bank-mark-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 800;
}

.bank-copy,
.mode-copy {
  flex: 1;
  min-width: 0;
}

.bank-name,
.mode-title {
  display: block;
  font-size: 28rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.bank-desc,
.mode-sub {
  display: block;
  margin-top: 7rpx;
  font-size: 22rpx;
  line-height: 1.4;
  color: #64748b;
}

.bank-count {
  padding: 7rpx 12rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 800;
  color: #0f766e;
  background: rgba(15, 118, 110, 0.09);
  flex-shrink: 0;
}

.scope-options {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 18rpx;
}

.scope-option {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 18rpx;
  border-radius: 24rpx;
  background: #f8fafc;
  border: 2rpx solid transparent;
}

.scope-option.active {
  background: #fff7ed;
  border-color: #f97316;
}

.scope-icon {
  width: 66rpx;
  height: 66rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.scope-icon--all {
  background: #dbeafe;
  color: #2563eb;
}

.scope-icon--wrong {
  background: #ffedd5;
  color: #ea580c;
}

.scope-icon-text {
  font-size: 26rpx;
  line-height: 1;
  font-weight: 800;
}

.scope-copy {
  flex: 1;
  min-width: 0;
}

.scope-title {
  display: block;
  font-size: 28rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.scope-sub {
  display: block;
  margin-top: 7rpx;
  font-size: 22rpx;
  line-height: 1.4;
  color: #64748b;
}

.scope-count {
  padding: 7rpx 12rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 800;
  color: #ea580c;
  background: rgba(249, 115, 22, 0.1);
  flex-shrink: 0;
}

.mode-icon {
  width: 66rpx;
  height: 66rpx;
  border-radius: 20rpx;
  background: #172554;
  color: #fff;
  font-size: 28rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.mode-option.active .mode-icon {
  background: #2563eb;
}

.start-panel {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 18rpx;
  margin-top: 22rpx;
  padding: 18rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 -8rpx 32rpx rgba(15, 23, 42, 0.08);
}

.start-info {
  flex: 1;
  min-width: 0;
}

.start-title {
  display: block;
  font-size: 27rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.start-sub {
  display: block;
  margin-top: 7rpx;
  font-size: 22rpx;
  color: #64748b;
}

.start-btn {
  height: 76rpx;
  min-width: 190rpx;
  padding: 0 26rpx;
  border-radius: 22rpx;
  background: #172554;
  box-shadow: 0 14rpx 30rpx rgba(23, 37, 84, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.start-btn.disabled {
  opacity: 0.48;
}

.start-btn-text {
  color: #fff;
  font-size: 27rpx;
  font-weight: 800;
}

.session-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 12rpx;
  padding: 22rpx;
  border-radius: 28rpx;
  background: #172554;
  box-shadow: 0 18rpx 40rpx rgba(15, 23, 42, 0.14);
}

.session-copy {
  min-width: 0;
}

.session-title {
  display: block;
  font-size: 30rpx;
  font-weight: 800;
  color: #fff;
}

.session-sub {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.7);
}

.change-btn {
  height: 60rpx;
  padding: 0 18rpx;
  border-radius: 18rpx;
  background: rgba(255, 255, 255, 0.12);
  color: #fbbf24;
  font-size: 23rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card {
  margin-top: 18rpx;
  padding: 26rpx;
  border-radius: 30rpx;
  background: rgba(255, 255, 255, 0.95);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 16rpx 38rpx rgba(15, 23, 42, 0.08);
}

.question-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.index {
  display: block;
  font-size: 22rpx;
  font-weight: 800;
  color: #0f766e;
}

.question-type {
  padding: 6rpx 13rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 800;
  color: #2563eb;
  background: rgba(37, 99, 235, 0.08);
}

.title {
  display: block;
  margin-top: 14rpx;
  font-size: 34rpx;
  line-height: 1.36;
  font-weight: 800;
  color: #172554;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  margin-top: 16rpx;
}

.tag {
  padding: 7rpx 12rpx;
  border-radius: 999rpx;
  background: #eef4ff;
  font-size: 20rpx;
  font-weight: 700;
  color: #49658f;
}

.options {
  margin-top: 20rpx;
  display: flex;
  flex-direction: column;
  gap: 13rpx;
}

.option {
  display: flex;
  align-items: flex-start;
  gap: 14rpx;
  padding: 18rpx;
  border-radius: 22rpx;
  background: #f8fafc;
  border: 2rpx solid transparent;
}

.option.selected {
  background: #eff6ff;
  border-color: #2563eb;
}

.badge {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: #172554;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  font-weight: 800;
  flex-shrink: 0;
}

.option.selected .badge {
  background: #2563eb;
}

.option-text {
  font-size: 25rpx;
  line-height: 1.5;
  color: #243043;
}

.qa-box {
  margin-top: 20rpx;
}

.answer {
  width: 100%;
  min-height: 210rpx;
  padding: 18rpx;
  border-radius: 22rpx;
  background: #f8fafc;
  color: #172554;
  font-size: 25rpx;
  line-height: 1.5;
  box-sizing: border-box;
}

.ph {
  color: #94a3b8;
}

.actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12rpx;
  margin-top: 20rpx;
}

.btn {
  height: 76rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 27rpx;
  font-weight: 800;
}

.ghost {
  background: #f1f5f9;
  color: #334155;
}

.primary {
  background: #172554;
  color: #fff;
  box-shadow: 0 12rpx 26rpx rgba(23, 37, 84, 0.18);
}

.feedback {
  margin-top: 18rpx;
  padding: 18rpx;
  border-radius: 22rpx;
  background: #ecfdf5;
  border: 1rpx solid rgba(15, 118, 110, 0.12);
}

.feedback.wrong {
  background: #fff7ed;
  border-color: rgba(249, 115, 22, 0.18);
}

.feedback-title {
  display: block;
  font-size: 25rpx;
  font-weight: 800;
  color: #0f766e;
}

.feedback.wrong .feedback-title {
  color: #ea580c;
}

.feedback-text {
  display: block;
  margin-top: 8rpx;
  font-size: 23rpx;
  color: #475569;
  line-height: 1.5;
}
</style>
