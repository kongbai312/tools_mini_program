<template>
  <view class="page">
    <PageHeader title="题库" tone="soft" compact />
    <view class="fixed-intro">
      <view class="toolbar">
        <view class="search-box">
          <view class="search-mark"><view class="search-icon" /></view>
          <input v-model="keyword" class="search-input" placeholder="搜索题库名称或说明" placeholder-class="ph" />
        </view>
        <view class="btn btn--primary" @tap="openBankForm">
          <text class="btn-plus">+</text>
          <text class="btn-text">新建</text>
        </view>
      </view>

      <view class="overview">
        <view class="overview-main">
          <text class="overview-title">题库资料库</text>
          <text class="overview-sub">按技术方向整理题目，点进题库即可维护题目内容。</text>
        </view>
        <view class="overview-stat">
          <text class="stat-num">{{ totalQuestions }}</text>
          <text class="stat-label">总题数</text>
        </view>
      </view>

    </view>

    <view class="section-head">
      <text class="section-title">全部题库</text>
      <text class="section-count">{{ filteredBanks.length }} 个</text>
    </view>

    <scroll-view class="scroll" scroll-y>
      <view class="bank-list">
        <view
          v-for="bank in filteredBanks"
          :key="bank.id"
          class="bank-card"
          @tap="openBank(bank.id)"
        >
          <view class="bank-main">
            <view class="bank-badge" :style="{ background: bank.color }">
              <text class="bank-badge-text">{{ bank.name.slice(0, 1) }}</text>
            </view>
            <view class="bank-copy">
              <text class="bank-name">{{ bank.name }}</text>
              <text class="bank-desc">{{ bank.description }}</text>
              <view class="bank-meta-row">
                <text class="bank-meta">共 {{ bank.questionCount }} 题</text>
              </view>
            </view>
          </view>
          <view class="bank-actions">
            <view class="mini-btn" @tap.stop="removeBank(bank.id)">
              <text class="mini-btn-text">删除</text>
            </view>
            <text class="bank-arrow">›</text>
          </view>
        </view>

        <view v-if="!filteredBanks.length" class="empty">
          <text class="empty-title">没有匹配的题库</text>
          <text class="empty-sub">换个关键词试试，或者新建一个题库。</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore } from '@/store/interview'

const store = useInterviewStore()
const keyword = ref('')

const totalQuestions = computed(() => store.banks.reduce((sum, bank) => sum + bank.questionCount, 0))

const filteredBanks = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return store.banks
  return store.banks.filter((bank) => {
    return [bank.name, bank.description, bank.id].join(' ').toLowerCase().includes(q)
  })
})

onShow(() => {
  void store.init()
})

function openBank(id: string) {
  uni.navigateTo({ url: `/subpackage/toolbox/interview/bank/index?bankId=${id}` })
}

function openBankForm() {
  uni.navigateTo({ url: '/subpackage/toolbox/interview/bank-form/index' })
}

function removeBank(id: string) {
  uni.showModal({
    title: '删除题库',
    content: '题库和题目都会一起删除，确认继续吗？',
    success: (res) => {
      if (!res.confirm) return
      void store.deleteBank(id)
    },
  })
}
</script>

<style scoped lang="scss">
.page {
  height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(circle at 12% 10%, rgba(245, 158, 11, 0.18) 0, rgba(245, 158, 11, 0) 170rpx),
    linear-gradient(180deg, #f4f1ff 0%, #f8fafc 38%, #fff8ed 100%);
}

.fixed-intro {
  flex-shrink: 0;
  padding: 0 28rpx;
}

.scroll {
  flex: 1;
  height: 0;
  min-height: 0;
  padding: 0 28rpx 40rpx;
  box-sizing: border-box;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-top: 12rpx;
}

.search-box {
  flex: 1;
  min-width: 0;
  height: 78rpx;
  padding: 0 20rpx;
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.88);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.06);
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.search-mark {
  width: 42rpx;
  height: 42rpx;
  border-radius: 50%;
  background: #eff6ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.search-icon {
  width: 16rpx;
  height: 16rpx;
  border: 3rpx solid #2563eb;
  border-radius: 50%;
  position: relative;
  box-sizing: border-box;
}

.search-icon::after {
  content: '';
  width: 8rpx;
  height: 3rpx;
  position: absolute;
  right: -6rpx;
  bottom: -3rpx;
  border-radius: 999rpx;
  background: #2563eb;
  transform: rotate(45deg);
  transform-origin: left center;
}

.search-input {
  width: 100%;
  height: 78rpx;
  font-size: 25rpx;
  color: #172554;
  box-sizing: border-box;
}

.ph {
  color: #94a3b8;
}

.btn {
  height: 78rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  border-radius: 22rpx;
  padding: 0 22rpx;
  background: #172554;
  box-shadow: 0 14rpx 30rpx rgba(23, 37, 84, 0.18);
  flex-shrink: 0;
}

.btn-plus {
  color: #fbbf24;
  font-size: 32rpx;
  line-height: 1;
  font-weight: 800;
}

.btn-text {
  color: #fff;
  font-size: 25rpx;
  font-weight: 800;
}

.overview {
  display: flex;
  align-items: stretch;
  gap: 18rpx;
  margin-top: 20rpx;
  padding: 26rpx;
  border-radius: 30rpx;
  background: linear-gradient(135deg, #172554 0%, #0f766e 100%);
  box-shadow: 0 20rpx 44rpx rgba(15, 23, 42, 0.16);
}

.overview-main {
  flex: 1;
  min-width: 0;
}


.overview-title {
  display: block;
  font-size: 38rpx;
  line-height: 1.15;
  color: #fff;
  font-weight: 800;
}

.overview-sub {
  display: block;
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.78);
}

.overview-stat {
  width: 132rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.14);
  border: 1rpx solid rgba(255, 255, 255, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.stat-num {
  font-size: 42rpx;
  line-height: 1;
  color: #fbbf24;
  font-weight: 800;
}

.stat-label {
  margin-top: 10rpx;
  font-size: 21rpx;
  color: rgba(255, 255, 255, 0.72);
}

.section-head {
  flex-shrink: 0;
  padding: 0 28rpx;
  box-sizing: border-box;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 28rpx;
}

.section-title {
  font-size: 28rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.section-count {
  font-size: 22rpx;
  color: #64748b;
}

.bank-list {
  margin-top: 14rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.bank-card {
  position: relative;
  padding: 22rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.94);
  border: 1rpx solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 14rpx 34rpx rgba(15, 23, 42, 0.07);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
}

.bank-main {
  display: flex;
  gap: 18rpx;
  min-width: 0;
  flex: 1;
}

.bank-badge {
  width: 82rpx;
  height: 82rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 10rpx 20rpx rgba(15, 23, 42, 0.14);
}

.bank-badge-text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 800;
}

.bank-copy {
  min-width: 0;
}

.bank-name {
  display: block;
  font-size: 31rpx;
  line-height: 1.2;
  font-weight: 800;
  color: #172554;
}

.bank-desc {
  display: block;
  margin-top: 8rpx;
  font-size: 23rpx;
  color: #64748b;
  line-height: 1.4;
}

.bank-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 12rpx;
}

.bank-meta {
  padding: 5rpx 12rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  line-height: 1.2;
  font-weight: 700;
}

.bank-meta {
  color: #0f766e;
  background: rgba(15, 118, 110, 0.09);
}
.bank-actions {
  display: flex;
  align-items: center;
  gap: 10rpx;
  flex-shrink: 0;
}

.mini-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 56rpx;
  padding: 0 14rpx;
  border-radius: 16rpx;
  background: #fff1f2;
}

.mini-btn-text {
  font-size: 22rpx;
  font-weight: 700;
  color: #e11d48;
}

.bank-arrow {
  font-size: 38rpx;
  line-height: 1;
  color: #94a3b8;
}

.empty {
  padding: 44rpx 24rpx;
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.8);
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
</style>
