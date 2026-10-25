<template>
  <view class="page">
    <PageHeader :title="directPractice ? '重练题目' : '刷题'" tone="soft" compact />
    <scroll-view class="scroll" scroll-y>
      <view v-if="initializing" class="direct-loading">
        <view class="loading-card">
          <view class="loading-orbit">
            <view class="loading-dot" />
          </view>
          <text class="direct-loading-title">{{ directPractice ? '正在打开题目' : '正在加载题库' }}</text>
          <text class="direct-loading-text">{{ directPractice ? '准备你的重练内容' : '准备刷题范围' }}</text>
        </view>
      </view>
      <block v-else-if="!started">
        <view class="setup-hero">
          <text class="setup-title">开始前先定范围</text>
          <text class="setup-sub">选择题库、练习范围和刷题模式，准备好后再进入答题。</text>
        </view>

        <view class="setup-card">
          <view class="section-head">
            <text class="section-title">选择题库</text>
            <text class="section-hint">已选 {{ store.selectedBankIds.length }} 个</text>
          </view>
          <view class="bank-options">
            <view
              v-for="item in store.banks"
              :key="item.id"
              class="bank-option"
              :class="{ active: store.selectedBankIds.includes(item.id) }"
              @tap="toggleBank(item.id)"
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
                <text class="scope-sub">练习所选题库的全部题目</text>
              </view>
              <text class="scope-count">{{ selectedQuestionCount }} 题</text>
            </view>
            <view class="scope-option" :class="{ active: scope === 'wrong' }" @tap="setScope('wrong')">
              <view class="scope-icon scope-icon--wrong">
                <text class="scope-icon-text">错</text>
              </view>
              <view class="scope-copy">
                <text class="scope-title">错题本</text>
              <text class="scope-sub">只练所选题库做错的题</text>
              </view>
              <text class="scope-count">{{ selectedWrongCount }} 题</text>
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

      </block>

      <block v-else-if="completed">
        <view class="completion-card">
          <view class="completion-mark">✓</view>
          <text class="completion-title">本轮练习完成</text>
          <text class="completion-desc">本轮题目已完成，共 {{ sessionQuestionIds.length }} 道，不会自动重复。</text>
          <view class="completion-btn" @tap="backToSetup">{{ directPractice ? '返回错题本' : '返回练习设置' }}</view>
        </view>
      </block>

      <block v-else>
        <view class="session-bar">
          <view class="session-copy">
            <text class="session-title">{{ practiceTitle }}</text>
            <text class="session-sub">{{ scopeText }} · {{ modeText }} · 第 {{ sessionCursor + 1 }} / {{ sessionQuestionIds.length }} 题</text>
          </view>
          <view class="change-btn" @tap="backToSetup">换题库</view>
        </view>

        <view class="card" v-if="current">
          <view class="question-top">
            <text class="index">Question {{ sessionCursor + 1 }}</text>
            <text class="question-type">{{ current.type === 'choice' ? '选择题' : '问答题' }}</text>
          </view>
          <text class="title">{{ current.title }}</text>
          <view v-if="currentImages.length" class="question-images">
            <image
              v-for="(url, index) in currentImages"
              :key="`${url}-${index}`"
              class="question-image"
              :src="url"
              mode="widthFix"
              @tap="previewQuestionImage(url)"
            />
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
            <text class="standard-answer">标准答案：{{ current.answerText }}</text>
            <view
              v-if="store.isCorrect === false"
              class="manual-correct-btn"
              @tap="markAnswerCorrect"
            >我觉得答对了，改判为答对</view>
            <view
              v-else
              class="manual-wrong-btn"
              @tap="markAnswerWrong"
            >我觉得答错了，改判为答错</view>
          </view>
        </view>
      </block>
    </scroll-view>

    <view v-if="!initializing && !started" class="start-panel">
      <view class="start-info">
        <text class="start-title">{{ practiceTitle }}</text>
        <text class="start-sub">{{ store.totalCount }} 道题 · {{ scopeText }} · {{ modeText }}</text>
        <text v-if="scope !== 'allWrong' && selectedBanks.length" class="start-banks">{{ selectedBanks.map((bank) => bank.name).join('、') }}</text>
      </view>
      <view class="start-btn" :class="{ disabled: !current }" @tap="startPractice">
        <text class="start-btn-text">开始刷题</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore, type PracticeMode, type PracticeScope } from '@/store/interview'

const store = useInterviewStore()
const started = ref(false)
const initializing = ref(false)
const completed = ref(false)
const sessionQuestionIds = ref<string[]>([])
const sessionCursor = ref(0)
const selected = ref<number | null>(null)
const answerText = ref('')
const routeScope = ref<PracticeScope>('all')
const routeQuestionId = ref('')
const routeBankId = ref('')
const directPractice = computed(() => Boolean(routeQuestionId.value))

const current = computed(() => store.currentQuestion)
const currentImages = computed(() => current.value?.imageUrls?.length ? current.value.imageUrls : current.value?.imageUrl ? [current.value.imageUrl] : [])
const activeBank = computed(() => store.activeBank)
const selectedBanks = computed(() => store.banks.filter((bank) => store.selectedBankIds.includes(bank.id)))
const selectedQuestionCount = computed(() => selectedBanks.value.reduce((count, bank) => count + (store.questionBankMap[bank.id]?.length || 0), 0))
const selectedWrongCount = computed(() => selectedBanks.value.reduce((count, bank) => count + store.getWrongCountByBank(bank.id), 0))
const mode = computed(() => store.practiceMode)
const scope = computed(() => store.practiceScope)
const modeText = computed(() => (mode.value === 'ordered' ? '顺序刷题' : '随机刷题'))
const scopeText = computed(() => {
  if (directPractice.value) return '当前题目'
  if (scope.value === 'allWrong') return '全部错题'
  return scope.value === 'all' ? '全部题目' : '错题本'
})
const practiceTitle = computed(() => {
  if (directPractice.value) return '重练当前题目'
  if (scope.value === 'allWrong') return '全部题库错题'
  const names = selectedBanks.value.map((bank) => bank.name)
  return names.length > 1 ? `${names[0]}等${names.length}个题库` : names[0] || activeBank.value?.name || '请选择题库'
})
const labels = ['A', 'B', 'C', 'D']

function previewQuestionImage(url: string) {
  uni.previewImage({ current: url, urls: currentImages.value })
}

onLoad((query = {}) => {
  routeScope.value = query.scope === 'allWrong' ? 'allWrong' : query.scope === 'wrong' ? 'wrong' : 'all'
  routeQuestionId.value = typeof query.questionId === 'string' ? query.questionId : ''
  routeBankId.value = typeof query.bankId === 'string' ? query.bankId : ''
})

onShow(() => {
  started.value = false
  initializing.value = true
  void initializePractice().finally(() => {
    initializing.value = false
  })
})

function setMode(value: PracticeMode) {
  store.setPracticeMode(value)
}

function setScope(value: PracticeScope) {
  store.setPracticeScope(value)
}

function toggleBank(bankId: string) {
  const selected = store.selectedBankIds.includes(bankId)
  if (selected && store.selectedBankIds.length === 1) {
    uni.showToast({ title: '至少保留一个题库', icon: 'none' })
    return
  }
  store.togglePracticeBank(bankId)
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
  sessionQuestionIds.value = [...store.orderedIds]
  // 每次开始新一轮都从第 1 题显示；随机模式只改变题目顺序。
  sessionCursor.value = 0
  const firstQuestionId = sessionQuestionIds.value[sessionCursor.value]
  if (firstQuestionId) store.pickQuestion(firstQuestionId)
  resetLocalAnswer()
  completed.value = false
  started.value = true
}

async function initializePractice() {
  await store.init()
  await store.prepareAllBankWrongData()
  const routeBank = routeBankId.value && store.banks.some((bank) => bank.id === routeBankId.value) ? routeBankId.value : ''
  if (routeBank) {
    await store.setActiveBank(routeBank)
    store.setPracticeBankSelection([routeBank])
  } else if (store.banks[0]) {
    // 每次进入刷题设置，默认选第一个题库。
    store.setPracticeBankSelection([store.banks[0].id])
  }
  store.setPracticeScope(routeScope.value)
  if (routeQuestionId.value && store.questionMap[routeQuestionId.value]) {
    // 单题重练不走错题集合，避免答对后题目从集合移除导致答题卡消失。
    store.setPracticeScope('all')
    sessionQuestionIds.value = [routeQuestionId.value]
    sessionCursor.value = 0
    store.pickQuestion(routeQuestionId.value)
    resetLocalAnswer()
    completed.value = false
    started.value = true
  }
}

function backToSetup() {
  if (directPractice.value) {
    uni.navigateBack({ delta: 1 })
    return
  }
  resetLocalAnswer()
  completed.value = false
  started.value = false
}

function selectOption(index: number) {
  selected.value = index
}

function prevQuestion() {
  if (sessionCursor.value <= 0) return
  sessionCursor.value -= 1
  store.pickQuestion(sessionQuestionIds.value[sessionCursor.value])
  resetLocalAnswer()
}

function nextQuestion() {
  if (sessionCursor.value >= sessionQuestionIds.value.length - 1) {
    completed.value = true
    resetLocalAnswer()
    return
  }
  sessionCursor.value += 1
  store.pickQuestion(sessionQuestionIds.value[sessionCursor.value])
  resetLocalAnswer()
}

function markAnswerCorrect() {
  store.markCurrentAnswerCorrect()
}

function markAnswerWrong() {
  store.markCurrentAnswerWrong()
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
  padding: 0 28rpx calc(180rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.direct-loading {
  height: calc(100vh - 88rpx);
  min-height: 560rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.loading-card {
  width: 450rpx;
  min-height: 270rpx;
  padding: 38rpx 30rpx 34rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(255, 255, 255, 0.82);
  border-radius: 32rpx;
  background: rgba(255, 255, 255, 0.76);
  box-shadow: 0 24rpx 60rpx rgba(23, 37, 84, 0.12), inset 0 1rpx 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(16rpx);
}

.loading-orbit {
  width: 82rpx;
  height: 82rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 6rpx solid rgba(37, 99, 235, 0.14);
  border-top-color: #2563eb;
  border-right-color: #14b8a6;
  border-radius: 50%;
  animation: loading-spin 1s linear infinite;
}

.loading-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: #f59e0b;
  box-shadow: 0 0 0 8rpx rgba(245, 158, 11, 0.12);
}

.direct-loading-title {
  margin-top: 26rpx;
  color: #172554;
  font-size: 30rpx;
  line-height: 1.2;
  font-weight: 800;
}

.direct-loading-text {
  margin-top: 12rpx;
  color: #64748b;
  font-size: 23rpx;
}

@keyframes loading-spin {
  to { transform: rotate(360deg); }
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
  position: fixed;
  left: 28rpx;
  right: 28rpx;
  bottom: calc(20rpx + env(safe-area-inset-bottom));
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 18rpx;
  margin: 0;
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

.start-banks {
  display: block;
  margin-top: 6rpx;
  font-size: 21rpx;
  line-height: 1.4;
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

.question-images {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 20rpx;
}

.question-image {
  width: 100%;
  border-radius: 16rpx;
  background: #f1f5f9;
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

.standard-answer {
  display: block;
  margin-top: 10rpx;
  color: #172554;
  font-size: 23rpx;
  font-weight: 700;
}

.manual-wrong-btn {
  min-height: 64rpx;
  margin-top: 16rpx;
  padding: 0 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(220, 38, 38, .2);
  border-radius: 16rpx;
  background: #fff;
  color: #dc2626;
  font-size: 22rpx;
  font-weight: 700;
}

.manual-correct-btn {
  min-height: 64rpx;
  margin-top: 16rpx;
  padding: 0 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(15, 118, 110, .2);
  border-radius: 16rpx;
  background: #fff;
  color: #0f766e;
  font-size: 22rpx;
  font-weight: 700;
}

.completion-card {
  margin-top: 26rpx;
  padding: 48rpx 30rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1rpx solid rgba(148, 163, 184, .16);
  border-radius: 30rpx;
  background: #fff;
  box-shadow: 0 14rpx 34rpx rgba(15, 23, 42, .07);
}

.completion-mark {
  width: 92rpx;
  height: 92rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #e7f6ef;
  color: #0f766e;
  font-size: 48rpx;
  font-weight: 800;
}

.completion-title {
  margin-top: 22rpx;
  color: #172554;
  font-size: 32rpx;
  font-weight: 800;
}

.completion-desc {
  margin-top: 10rpx;
  color: #64748b;
  font-size: 23rpx;
  text-align: center;
}

.completion-btn {
  min-height: 72rpx;
  margin-top: 28rpx;
  padding: 0 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 18rpx;
  background: #172554;
  color: #fff;
  font-size: 23rpx;
  font-weight: 700;
}

.feedback-text {
  display: block;
  margin-top: 8rpx;
  font-size: 23rpx;
  color: #475569;
  line-height: 1.5;
}
</style>
