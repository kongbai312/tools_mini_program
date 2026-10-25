<template>
  <view class="page">
    <PageHeader title="题库详情" tone="soft" compact />
    <scroll-view class="scroll" scroll-y>
      <view class="head">
        <view class="title-row">
          <view class="bank-logo" :style="{ background: bank?.color || '#172554' }">
            <text class="bank-logo-text">{{ bank?.name?.slice(0, 1) || '题' }}</text>
          </view>
          <view class="title-copy">
            <text class="bank-title">{{ bank?.name || '题库详情' }}</text>
          </view>
        </view>
        <text class="desc">{{ bank?.description }}</text>
        <view class="stats">
          <view class="stat">
            <text class="stat-num">{{ allItems.length }}</text>
            <text class="stat-label">题目</text>
          </view>
          <view class="stat">
            <text class="stat-num">{{ totalPages }}</text>
            <text class="stat-label">分页</text>
          </view>
        </view>
      </view>

      <view class="toolbar">
        <view class="search-box">
          <input
            v-model="keyword"
            class="search-input"
            placeholder="关键字搜索题目"
            placeholder-class="ph"
            confirm-type="search"
            @confirm="applySearch"
          />
        </view>
        <view class="search-btn" @tap="applySearch">
          <text class="search-btn-text">搜索</text>
        </view>
      </view>

      <view class="section-head">
        <view class="section-copy">
          <text class="section-title">题目列表</text>
          <text class="section-sub">{{ filtered.length }} 道题</text>
        </view>
        <view class="add-btn" @tap="openForm()">
          <text class="add-plus">+</text>
          <text class="add-text">新增题目</text>
        </view>
      </view>

      <view class="list">
        <view v-if="loading" class="content-loading">
          <view class="loading-spinner"></view>
          <text class="loading-title">正在加载题目</text>
          <text class="loading-desc">正在同步题库内容，请稍候…</text>
        </view>

        <view v-else v-for="item in pageItems" :key="item.id" class="item">
          <view class="item-main" @tap="openForm(item.id)">
            <text class="item-title">{{ item.title }}</text>
            <text class="item-meta">{{ item.type === 'choice' ? '选择题' : '问答题' }}</text>
            <text class="item-answer" v-if="item.type === 'qa'">{{ item.answerText }}</text>
          </view>
          <view class="item-actions">
            <view class="mini-btn" @tap.stop="removeQuestion(item.id)">
              <text class="mini-btn-text">删除</text>
            </view>
          </view>
        </view>

        <view v-if="!loading && !pageItems.length" class="empty">
          <text class="empty-title">没有匹配题目</text>
          <text class="empty-sub">换个关键词搜索，或新增一道题目。</text>
        </view>
      </view>

      <view v-if="!loading" class="pager">
        <view class="pager-btn" @tap="prevPage"><text class="pager-text">上一页</text></view>
        <text class="pager-meta">第 {{ page }} / {{ totalPages }} 页</text>
        <view class="pager-btn" @tap="nextPage"><text class="pager-text">下一页</text></view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore } from '@/store/interview'

const store = useInterviewStore()
const bankId = ref('')
const page = ref(1)
const pageSize = 8
const keyword = ref('')
const submittedKeyword = ref('')
const loading = ref(true)

const bank = computed(() => store.banks.find((item) => item.id === bankId.value))

const allItems = computed(() => store.questionBankMap[bankId.value] || [])
const filtered = computed(() => {
  const q = submittedKeyword.value.trim().toLowerCase()
  if (!q) return allItems.value
  return allItems.value.filter((item) => [item.title, item.analysis, item.answerText].join(' ').toLowerCase().includes(q))
})
const totalPages = computed(() => Math.max(Math.ceil(filtered.value.length / pageSize), 1))
const pageItems = computed(() => {
  const start = (page.value - 1) * pageSize
  return filtered.value.slice(start, start + pageSize)
})

watch(submittedKeyword, () => { page.value = 1 })
watch(filtered, () => { if (page.value > totalPages.value) page.value = totalPages.value })

onLoad((query = {}) => {
  bankId.value = typeof query.bankId === 'string' ? query.bankId : ''
})

onShow(() => {
  void loadBankData()
})

async function loadBankData() {
  loading.value = true
  try {
    await store.init()
    if (bankId.value && store.banks.some((item) => item.id === bankId.value)) {
      await store.setActiveBank(bankId.value)
    }
  } finally {
    loading.value = false
  }
}

function openForm(questionId = '') {
  uni.navigateTo({ url: `/subpackage/toolbox/interview/question-form/index?bankId=${bankId.value}${questionId ? `&questionId=${questionId}` : ''}` })
}

function applySearch() {
  submittedKeyword.value = keyword.value.trim()
}

function removeQuestion(questionId: string) {
  uni.showModal({
    title: '删除题目',
    content: '确认删除这道题吗？',
    success: (res) => {
      if (!res.confirm) return
      void store.deleteQuestion(questionId)
        .then(() => uni.showToast({ title: '删除成功', icon: 'success' }))
        .catch((error) => uni.showToast({ title: error instanceof Error ? error.message : '删除失败', icon: 'none' }))
    },
  })
}

function prevPage() {
  page.value = Math.max(page.value - 1, 1)
}

function nextPage() {
  page.value = Math.min(page.value + 1, totalPages.value)
}
</script>

<style scoped lang="scss">
.page {
  position: relative;
  min-height: 100vh;
  background:
    radial-gradient(circle at 14% 10%, rgba(245, 158, 11, 0.16) 0, rgba(245, 158, 11, 0) 170rpx),
    linear-gradient(180deg, #f4f1ff 0%, #f8fafc 38%, #fff8ed 100%);
}

.scroll {
  height: calc(100vh - 88rpx);
  padding: 0 28rpx 40rpx;
  box-sizing: border-box;
}

.content-loading {
  min-height: 250rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  border: 1rpx solid rgba(148, 163, 184, .16);
  border-radius: 28rpx;
  background: rgba(255, 255, 255, .88);
  box-shadow: 0 14rpx 36rpx rgba(15, 23, 42, .07);
}

.loading-spinner {
  width: 54rpx;
  height: 54rpx;
  border: 6rpx solid #dbe7f0;
  border-top-color: #0f766e;
  border-radius: 50%;
  animation: loading-spin .8s linear infinite;
}

.loading-title {
  display: block;
  margin-top: 14rpx;
  color: #172554;
  font-size: 27rpx;
  font-weight: 800;
}

.loading-desc {
  display: block;
  margin-top: 2rpx;
  text-align: center;
  color: #8491a2;
  font-size: 21rpx;
}

@keyframes loading-spin {
  to { transform: rotate(360deg); }
}

.head {
  margin-top: 12rpx;
  padding: 28rpx;
  border-radius: 30rpx;
  background: linear-gradient(135deg, #172554 0%, #0f766e 100%);
  box-shadow: 0 20rpx 44rpx rgba(15, 23, 42, 0.16);
}

.title-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.bank-logo {
  width: 78rpx;
  height: 78rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 10rpx 22rpx rgba(0, 0, 0, 0.14);
}

.bank-logo-text {
  font-size: 30rpx;
  line-height: 1;
  font-weight: 800;
  color: #fff;
}

.title-copy {
  min-width: 0;
  flex: 1;
}


.bank-title {
  display: block;
  margin-top: 8rpx;
  font-size: 40rpx;
  line-height: 1.12;
  font-weight: 800;
  color: #fff;
}

.desc {
  display: block;
  margin-top: 16rpx;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.76);
  line-height: 1.48;
}

.stats {
  display: flex;
  gap: 14rpx;
  margin-top: 20rpx;
}

.stat {
  min-width: 112rpx;
  padding: 14rpx 18rpx;
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.12);
  border: 1rpx solid rgba(255, 255, 255, 0.14);
}

.stat-num {
  display: block;
  font-size: 32rpx;
  line-height: 1;
  font-weight: 800;
  color: #fbbf24;
}

.stat-label {
  display: block;
  margin-top: 8rpx;
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.68);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-top: 18rpx;
}

.search-box {
  flex: 1;
  min-width: 0;
  height: 80rpx;
  padding: 0 20rpx;
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.9);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.06);
  display: flex;
  align-items: center;
}

.search-input {
  width: 100%;
  height: 80rpx;
  font-size: 25rpx;
  color: #172554;
  box-sizing: border-box;
}

.ph {
  color: #94a3b8;
}

.search-btn {
  height: 80rpx;
  min-width: 112rpx;
  padding: 0 22rpx;
  border-radius: 22rpx;
  background: #172554;
  box-shadow: 0 14rpx 30rpx rgba(23, 37, 84, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.search-btn-text {
  font-size: 25rpx;
  font-weight: 800;
  color: #fff;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 24rpx;
}

.section-copy {
  min-width: 0;
}

.section-title {
  display: block;
  font-size: 30rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.section-sub {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #64748b;
}

.add-btn {
  height: 66rpx;
  padding: 0 18rpx;
  border-radius: 20rpx;
  background: #ecfdf5;
  border: 1rpx solid rgba(15, 118, 110, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  flex-shrink: 0;
}

.add-plus {
  font-size: 28rpx;
  line-height: 1;
  font-weight: 800;
  color: #0f766e;
}

.add-text {
  font-size: 23rpx;
  font-weight: 800;
  color: #0f766e;
}

.list {
  margin-top: 14rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.item {
  padding: 20rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.94);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 12rpx 30rpx rgba(15, 23, 42, 0.07);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14rpx;
}

.item-main {
  flex: 1;
  min-width: 0;
}

.item-title {
  display: block;
  font-size: 27rpx;
  line-height: 1.36;
  font-weight: 800;
  color: #172554;
}

.item-meta,
.item-answer {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #64748b;
  line-height: 1.45;
}

.item-answer {
  color: #475569;
}

.item-actions {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
}

.mini-btn {
  height: 54rpx;
  padding: 0 14rpx;
  border-radius: 16rpx;
  background: #fff1f2;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mini-btn-text {
  font-size: 22rpx;
  font-weight: 700;
  color: #e11d48;
}

.empty {
  padding: 44rpx 24rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.82);
  text-align: center;
}

.empty-title {
  display: block;
  font-size: 28rpx;
  font-weight: 800;
  color: #172554;
}

.empty-sub {
  display: block;
  margin-top: 10rpx;
  font-size: 23rpx;
  color: #64748b;
}

.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18rpx;
}

.pager-btn {
  height: 64rpx;
  padding: 0 18rpx;
  border-radius: 18rpx;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(16,35,63,.08);
}

.pager-text,
.pager-meta {
  font-size: 22rpx;
  color: #314156;
  font-weight: 700;
}
</style>
