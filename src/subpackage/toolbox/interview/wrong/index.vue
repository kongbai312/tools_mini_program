<template>
  <view class="page">
    <PageHeader title="错题本" tone="soft" compact />
    <scroll-view class="scroll" scroll-y>
      <view class="selector-card">
        <view class="selector-head">
          <view>
            <text class="section-title">题库范围</text>
            <text class="section-sub">下拉选择要查看的错题来源</text>
          </view>
          <text class="section-count">{{ selectedWrongCount }} 道</text>
        </view>

        <picker mode="selector" :range="bankPickerLabels" :value="pickerIndex" @change="onBankPick">
          <view class="dropdown">
            <view class="dropdown-main">
              <view class="dropdown-mark" :style="{ background: selectedBankColor }">
                <text class="dropdown-mark-text">{{ selectedMark }}</text>
              </view>
              <view class="dropdown-copy">
                <text class="dropdown-title">{{ selectedTitle }}</text>
                <text class="dropdown-sub">{{ selectedSub }}</text>
              </view>
            </view>
            <image class="dropdown-arrow" src="/static/imgs/interview-chevron-down.svg" mode="aspectFit" />
          </view>
        </picker>
      </view>

      <view class="list-head">
        <view>
          <text class="list-title">{{ selectedTitle }}</text>
        </view>
        <view v-if="selectedWrongCount" class="practice-btn" @tap="openPractice()">
          <text class="practice-btn-text">开始复盘</text>
        </view>
      </view>

      <view class="search-bar">
        <text class="search-icon">⌕</text>
        <input
          class="search-input"
          :value="searchInput"
          placeholder="搜索题目标题"
          placeholder-class="search-placeholder"
          confirm-type="search"
          @input="onSearchInput"
          @confirm="applySearch"
        />
        <text v-if="searchInput || searchKeyword" class="search-clear" @tap="clearSearch">清除</text>
        <text class="search-submit" @tap="applySearch">搜索</text>
      </view>

      <view class="list">
        <view v-if="loading" class="list-loading">
          <view class="loading-spinner"></view>
          <text class="loading-text">正在加载题目...</text>
        </view>

        <template v-else>
        <view v-for="item in paginatedQuestions" :key="item.id" class="card">
          <view class="card-main" @tap="openPractice(item.id)">
            <view class="card-top">
              <text class="question-type">{{ item.type === 'choice' ? '选择题' : '问答题' }}</text>
              <text v-if="isAllSelected" class="bank-name">{{ getBankName(item.bankId) }}</text>
            </view>
            <text class="title">{{ item.title }}</text>
            <view class="stats-row">
              <view class="card-meta">
                <text class="stat correct">答对：{{ item.correctCount }}</text>
                <text class="stat wrong">答错：{{ item.wrongCount }}</text>
              </view>
            </view>
          </view>
          <view class="actions">
            <view class="btn retry" @tap="openPractice(item.id)">重练</view>
            <view class="btn remove" @tap.stop="store.removeFromWrongBook(item.id)">移除</view>
          </view>
        </view>

        <view v-if="!filteredWrongQuestions.length" class="empty">
          <view class="empty-icon">
            <text>{{ searchKeyword ? '⌕' : '✓' }}</text>
          </view>
          <text class="empty-title">{{ searchKeyword ? '没有找到匹配的错题' : emptyTitle }}</text>
          <text class="empty-sub">{{ searchKeyword ? '试试其他题目标题关键词。' : '做错的题会自动收录到这里，之后可以按题库或全部复盘。' }}</text>
        </view>

        <view v-if="pageCount > 1" class="pagination">
          <view class="page-btn" :class="{ disabled: currentPage <= 1 }" @tap="goToPage(currentPage - 1)">上一页</view>
          <text class="page-indicator">{{ currentPage }} / {{ pageCount }}</text>
          <view class="page-btn" :class="{ disabled: currentPage >= pageCount }" @tap="goToPage(currentPage + 1)">下一页</view>
        </view>

        </template>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore } from '@/store/interview'

const store = useInterviewStore()
const selectedBankKey = ref('all')
const loading = ref(false)
const searchInput = ref('')
const searchKeyword = ref('')
const currentPage = ref(1)
const pageSize = 10

const isAllSelected = computed(() => selectedBankKey.value === 'all')
const totalWrongCount = computed(() => store.allWrongCount)
const selectedBank = computed(() => store.banks.find((item) => item.id === selectedBankKey.value) || null)
const selectedWrongQuestions = computed(() => {
  if (isAllSelected.value) return store.allWrongQuestions
  return store.getWrongQuestionsByBank(selectedBankKey.value)
})
const selectedWrongCount = computed(() => selectedWrongQuestions.value.length)
const filteredWrongQuestions = computed(() => {
  const keyword = searchKeyword.value.trim().toLocaleLowerCase()
  if (!keyword) return selectedWrongQuestions.value
  return selectedWrongQuestions.value.filter((question) => {
    return question.title.toLocaleLowerCase().includes(keyword)
  })
})
const pageCount = computed(() => Math.max(1, Math.ceil(filteredWrongQuestions.value.length / pageSize)))
const paginatedQuestions = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredWrongQuestions.value.slice(start, start + pageSize)
})
const bankPickerOptions = computed(() => [
  { label: `全部题库（${totalWrongCount.value}）`, value: 'all' },
  ...store.banks.map((bank) => ({
    label: `${bank.name}（${store.getWrongCountByBank(bank.id)}）`,
    value: bank.id,
  })),
])
const bankPickerLabels = computed(() => bankPickerOptions.value.map((item) => item.label))
const pickerIndex = computed(() => Math.max(bankPickerOptions.value.findIndex((item) => item.value === selectedBankKey.value), 0))
const selectedTitle = computed(() => (isAllSelected.value ? '全部题库' : selectedBank.value?.name || '当前题库'))
const selectedSub = computed(() => (isAllSelected.value ? '所有题库错题合并复盘' : selectedBank.value?.description || '按题库查看错题'))
const selectedBankColor = computed(() => (isAllSelected.value ? '#9a3412' : selectedBank.value?.color || '#172554'))
const selectedMark = computed(() => (isAllSelected.value ? '全' : selectedTitle.value.slice(0, 1)))
const emptyTitle = computed(() => (isAllSelected.value ? '全部题库都没有错题' : '这个题库还没有错题'))

watch(pageCount, (count) => {
  if (currentPage.value > count) currentPage.value = count
})

onShow(() => {
  void initializeWrongBook()
})

async function initializeWrongBook() {
  loading.value = true
  try {
    await store.init()
    await store.prepareAllBankWrongData()
  } finally {
    loading.value = false
  }
}

async function onBankPick(event: { detail: { value: number } }) {
  const option = bankPickerOptions.value[event.detail.value]
  if (!option) return
  selectedBankKey.value = option.value
  currentPage.value = 1
  loading.value = true
  try {
    if (option.value !== 'all') {
      await store.setActiveBank(option.value)
      await store.prepareAllBankWrongData()
    }
  } finally {
    loading.value = false
  }
}

function onSearchInput(event: { detail: { value: string } }) {
  searchInput.value = event.detail.value
}

function applySearch() {
  searchKeyword.value = searchInput.value.trim()
  searchInput.value = searchKeyword.value
  currentPage.value = 1
}

function clearSearch() {
  searchInput.value = ''
  searchKeyword.value = ''
  currentPage.value = 1
}

function goToPage(page: number) {
  if (page < 1 || page > pageCount.value || page === currentPage.value) return
  currentPage.value = page
}

function getBankName(bankId: string) {
  return store.banks.find((bank) => bank.id === bankId)?.name || '题库'
}

function openPractice(questionId = '') {
  const scope = isAllSelected.value ? 'allWrong' : 'wrong'
  const bankQuery = isAllSelected.value ? '' : `&bankId=${selectedBankKey.value}`
  const questionQuery = questionId ? `&questionId=${questionId}` : ''
  uni.navigateTo({
    url: `/subpackage/toolbox/interview/practice/index?scope=${scope}${bankQuery}${questionQuery}`,
  })
}
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 84% 10%, rgba(249, 115, 22, 0.18) 0, rgba(249, 115, 22, 0) 180rpx),
    linear-gradient(180deg, #f4f1ff 0%, #f8fafc 38%, #fff8ed 100%);
}

.scroll {
  height: calc(100vh - 88rpx);
  padding: 0 28rpx 40rpx;
  box-sizing: border-box;
}

.hero {
  display: flex;
  align-items: stretch;
  gap: 18rpx;
  margin-top: 12rpx;
  padding: 28rpx;
  border-radius: 32rpx;
  background: linear-gradient(135deg, #172554 0%, #9a3412 100%);
  box-shadow: 0 22rpx 46rpx rgba(15, 23, 42, 0.16);
}

.hero-copy {
  flex: 1;
  min-width: 0;
}

.hero-kicker {
  display: block;
  font-size: 20rpx;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.62);
}

.hero-title {
  display: block;
  margin-top: 10rpx;
  font-size: 42rpx;
  line-height: 1.15;
  font-weight: 800;
  color: #fff;
}

.hero-sub {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.78);
}

.hero-stat {
  width: 132rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.12);
  border: 1rpx solid rgba(255, 255, 255, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hero-stat-num {
  font-size: 42rpx;
  line-height: 1;
  font-weight: 800;
  color: #fdba74;
}

.hero-stat-label {
  margin-top: 10rpx;
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.7);
}

.selector-card {
  margin-top: 20rpx;
  padding: 24rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.92);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 14rpx 34rpx rgba(15, 23, 42, 0.07);
}

.selector-head,
.list-head,
.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.stats-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 10rpx;
  min-height: 28rpx;
}

.card-meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10rpx;
  min-width: 0;
  flex-wrap: wrap;
}

.stat {
  font-size: 20rpx;
  font-weight: 700;
  white-space: nowrap;
}

.stat.correct {
  color: #16a34a;
}

.stat.wrong {
  color: #ef4444;
}

.section-title,
.list-title {
  display: block;
  font-size: 29rpx;
  line-height: 1.2;
  color: #172554;
  font-weight: 800;
}

.section-sub,
.list-sub {
  display: block;
  margin-top: 7rpx;
  font-size: 22rpx;
  color: #64748b;
}

.section-count {
  padding: 7rpx 14rpx;
  border-radius: 999rpx;
  background: #fff7ed;
  color: #ea580c;
  font-size: 22rpx;
  font-weight: 800;
  flex-shrink: 0;
}

.dropdown {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 18rpx;
  padding: 18rpx;
  border-radius: 24rpx;
  background: #f8fafc;
  border: 2rpx solid rgba(249, 115, 22, 0.18);
}

.dropdown-main {
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-width: 0;
}

.dropdown-mark {
  width: 70rpx;
  height: 70rpx;
  border-radius: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.dropdown-mark-text {
  color: #fff;
  font-size: 27rpx;
  font-weight: 800;
}

.dropdown-copy {
  min-width: 0;
}

.dropdown-title {
  display: block;
  font-size: 28rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.dropdown-sub {
  display: block;
  margin-top: 7rpx;
  font-size: 22rpx;
  line-height: 1.35;
  color: #64748b;
}

.dropdown-arrow {
  width: 38rpx;
  height: 38rpx;
  padding: 8rpx;
  border-radius: 50%;
  background: #fff7ed;
  flex-shrink: 0;
}

.list-head {
  margin-top: 28rpx;
}

.practice-btn {
  height: 64rpx;
  padding: 0 18rpx;
  border-radius: 20rpx;
  background: #fff7ed;
  border: 1rpx solid rgba(249, 115, 22, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
}

.practice-btn-text {
  font-size: 23rpx;
  font-weight: 800;
  color: #ea580c;
}

.search-bar {
  height: 76rpx;
  margin-top: 20rpx;
  padding: 0 20rpx;
  display: flex;
  align-items: center;
  gap: 12rpx;
  border: 1rpx solid rgba(148, 163, 184, 0.2);
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 8rpx 22rpx rgba(15, 23, 42, 0.04);
}

.search-icon {
  color: #94a3b8;
  font-size: 36rpx;
  line-height: 1;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  color: #172554;
  font-size: 24rpx;
}

.search-placeholder {
  color: #94a3b8;
}

.search-submit {
  flex-shrink: 0;
  padding: 12rpx 18rpx;
  border-radius: 16rpx;
  background: #fff1e8;
  color: #ea580c;
  font-size: 22rpx;
  font-weight: 800;
}

.search-clear {
  flex-shrink: 0;
  padding: 8rpx 4rpx 8rpx 0;
  color: #ea580c;
  font-size: 22rpx;
  font-weight: 700;
}

.list {
  margin-top: 14rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.list-loading {
  min-height: 180rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.88);
  color: #64748b;
}

.loading-spinner {
  width: 30rpx;
  height: 30rpx;
  border: 4rpx solid #fed7aa;
  border-top-color: #ea580c;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  font-size: 23rpx;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24rpx;
  padding: 12rpx 0 28rpx;
}

.page-btn {
  min-width: 126rpx;
  height: 62rpx;
  padding: 0 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(23, 37, 84, 0.12);
  border-radius: 18rpx;
  background: #fff;
  color: #172554;
  font-size: 22rpx;
  font-weight: 700;
}

.page-btn.disabled {
  border-color: rgba(148, 163, 184, 0.12);
  background: #f1f5f9;
  color: #a0aec0;
}

.page-indicator {
  min-width: 76rpx;
  color: #64748b;
  font-size: 22rpx;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.card {
  padding: 20rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.94);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 12rpx 30rpx rgba(15, 23, 42, 0.07);
}

.card-main {
  padding-bottom: 14rpx;
}

.question-type,
.bank-name {
  display: inline-flex;
  padding: 6rpx 11rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  font-weight: 800;
}

.question-type {
  color: #ea580c;
  background: #fff7ed;
}

.bank-name {
  color: #2563eb;
  background: #eff6ff;
}

.title {
  display: block;
  margin-top: 10rpx;
  font-size: 28rpx;
  font-weight: 800;
  color: #172554;
  line-height: 1.4;
}

.meta {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.45;
  color: #64748b;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10rpx;
  padding-top: 14rpx;
  border-top: 1rpx solid rgba(148, 163, 184, 0.12);
}

.btn {
  min-width: 96rpx;
  height: 58rpx;
  padding: 0 18rpx;
  border-radius: 17rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  font-weight: 800;
}

.retry {
  background: #172554;
  color: #fff;
}

.remove {
  background: #f1f5f9;
  color: #64748b;
}

.empty {
  padding: 52rpx 24rpx;
  border-radius: 26rpx;
  background: rgba(255, 255, 255, 0.84);
  text-align: center;
}

.empty-icon {
  width: 72rpx;
  height: 72rpx;
  margin: 0 auto;
  border-radius: 24rpx;
  background: #ecfdf5;
  color: #0f766e;
  font-size: 38rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-title {
  display: block;
  margin-top: 18rpx;
  font-size: 28rpx;
  font-weight: 800;
  color: #172554;
}

.empty-sub {
  display: block;
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.45;
  color: #64748b;
}
</style>
