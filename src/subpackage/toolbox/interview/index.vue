<template>
  <view class="interview-home">
    <view class="home-header" :style="{ height: `${layout.navBarHeight}px` }">
      <view class="status-placeholder" :style="{ height: `${layout.statusBarHeight}px` }" />
      <view class="header-bar" :style="{ height: `${layout.navContentHeight}px` }">
        <view class="header-back" @tap="goBack">
          <text class="back-icon">‹</text>
        </view>
        <text class="header-title">面试题</text>
      </view>
    </view>

    <scroll-view
      class="home-scroll"
      scroll-y
      :enhanced="true"
      :bounces="false"
      :show-scrollbar="false"
      :style="{ top: `${layout.navBarHeight}px` }"
    >
      <view class="hero">
        <view class="hero-copy">
          <text class="hero-title">面试题训练</text>
          <text class="hero-sub">管理题库、快速刷题、复盘错题，把零散准备收进一个清爽流程。</text>
        </view>
        <view class="hero-board">
          <view class="board-row is-long" />
          <view class="board-row" />
          <view class="board-row is-short" />
          <view class="board-dot dot-blue" />
          <view class="board-dot dot-amber" />
        </view>
      </view>

      <view class="quick-strip">
        <view class="quick-item">
          <text class="quick-num">3</text>
          <text class="quick-label">核心入口</text>
        </view>
        <view class="quick-item">
          <text class="quick-num">题</text>
          <text class="quick-label">题库驱动</text>
        </view>
        <view class="quick-item">
          <text class="quick-num">错</text>
          <text class="quick-label">错题复盘</text>
        </view>
      </view>

      <view class="entry-grid">
        <view
          v-for="entry in entries"
          :key="entry.title"
          class="entry-card"
          :class="entry.tone"
          @tap="go(entry.url)"
        >
          <view class="entry-icon-wrap">
            <image class="entry-icon" :src="entry.icon" mode="aspectFit" />
          </view>
          <view class="entry-copy">
            <view class="entry-head">
              <text class="entry-title">{{ entry.title }}</text>
              <text class="entry-meta">{{ entry.meta }}</text>
            </view>
            <text class="entry-sub">{{ entry.sub }}</text>
          </view>
          <text class="entry-arrow">›</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { useNavBarLayout } from '@/composables/useNavBarLayout'

const { layout } = useNavBarLayout()

const entries = [
  {
    title: '题库',
    meta: '整理',
    sub: '新建、搜索、分页管理题库和题目',
    icon: '/subpackage/toolbox/static/imgs/interview_bank.svg',
    url: '/subpackage/toolbox/interview/banks/index',
    tone: 'tone-bank',
  },
  {
    title: '刷题',
    meta: '训练',
    sub: '顺序或随机刷题，支持选择题和问答题',
    icon: '/subpackage/toolbox/static/imgs/interview_practice.svg',
    url: '/subpackage/toolbox/interview/practice/index',
    tone: 'tone-practice',
  },
  {
    title: '错题本',
    meta: '复盘',
    sub: '按题库查看错题，直接重练或移除',
    icon: '/subpackage/toolbox/static/imgs/interview_wrong.svg',
    url: '/subpackage/toolbox/interview/wrong/index',
    tone: 'tone-wrong',
  },
] as const

function go(url: string) {
  uni.navigateTo({ url })
}

function goBack() {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.interview-home {
  position: fixed;
  inset: 0;
  height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(circle at 16% 8%, rgba(250, 204, 21, 0.2) 0, rgba(250, 204, 21, 0) 180rpx),
    linear-gradient(180deg, #f4f1ff 0%, #f8fafc 36%, #fff8ed 100%);
}

.home-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2;
  box-sizing: border-box;
  background: linear-gradient(180deg, #ede9fe 0%, #f5f3ff 100%);
}

.status-placeholder {
  width: 100%;
}

.header-bar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-back {
  position: absolute;
  left: 24rpx;
  top: 50%;
  width: 56rpx;
  height: 56rpx;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(139, 92, 246, 0.12);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.75);
}

.back-icon {
  margin-top: -4rpx;
  color: #7c3aed;
  font-size: 40rpx;
  line-height: 1;
}

.header-title {
  max-width: 50%;
  overflow: hidden;
  color: #312e81;
  font-size: 32rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.home-scroll {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  overscroll-behavior: none;
  padding: 0 28rpx 40rpx;
  box-sizing: border-box;
}

.hero {
  position: relative;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  min-height: 220rpx;
  margin-top: 10rpx;
  padding: 32rpx;
  border-radius: 36rpx;
  overflow: hidden;
  background: linear-gradient(135deg, #172554 0%, #0f766e 58%, #f59e0b 145%);
  box-shadow: 0 26rpx 54rpx rgba(15, 23, 42, 0.18);
}

.hero::before {
  content: '';
  position: absolute;
  right: -52rpx;
  top: -56rpx;
  width: 210rpx;
  height: 210rpx;
  border-radius: 50%;
  border: 34rpx solid rgba(255, 255, 255, 0.1);
}

.hero-copy {
  position: relative;
  z-index: 1;
  flex: 1;
  padding-right: 22rpx;
}

.hero-kicker {
  display: block;
  font-size: 22rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.72);
}

.hero-title {
  display: block;
  margin-top: 12rpx;
  font-size: 50rpx;
  line-height: 1.08;
  font-weight: 800;
  color: #fff;
}

.hero-sub {
  display: block;
  max-width: 430rpx;
  margin-top: 14rpx;
  font-size: 25rpx;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.84);
}

.hero-board {
  position: relative;
  z-index: 1;
  align-self: center;
  width: 150rpx;
  height: 150rpx;
  padding: 26rpx 20rpx;
  border-radius: 30rpx;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.14);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.board-row {
  height: 12rpx;
  margin-bottom: 18rpx;
  border-radius: 99rpx;
  background: rgba(255, 255, 255, 0.86);
}

.board-row.is-long {
  width: 94rpx;
}

.board-row.is-short {
  width: 58rpx;
  margin-bottom: 0;
}

.board-dot {
  position: absolute;
  width: 24rpx;
  height: 24rpx;
  border-radius: 50%;
  box-shadow: 0 6rpx 14rpx rgba(15, 23, 42, 0.16);
}

.dot-blue {
  right: 18rpx;
  top: 18rpx;
  background: #60a5fa;
}

.dot-amber {
  right: 36rpx;
  bottom: 20rpx;
  background: #fbbf24;
}

.quick-strip {
  display: flex;
  gap: 14rpx;
  margin-top: 20rpx;
}

.quick-item {
  flex: 1;
  padding: 18rpx 10rpx;
  border-radius: 22rpx;
  text-align: center;
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(148, 163, 184, 0.18);
}

.quick-num {
  display: block;
  font-size: 30rpx;
  line-height: 1;
  font-weight: 800;
  color: #172554;
}

.quick-label {
  display: block;
  margin-top: 8rpx;
  font-size: 21rpx;
  color: #64748b;
}

.entry-grid {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  margin-top: 24rpx;
}

.entry-card {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 142rpx;
  padding: 24rpx 82rpx 24rpx 22rpx;
  border-radius: 28rpx;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.92);
  border: 1rpx solid rgba(148, 163, 184, 0.16);
  box-shadow: 0 16rpx 38rpx rgba(15, 23, 42, 0.08);
}

.entry-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 28rpx;
  bottom: 28rpx;
  width: 8rpx;
  border-radius: 0 99rpx 99rpx 0;
  background: #2563eb;
}

.tone-practice::before {
  background: #0f766e;
}

.tone-wrong::before {
  background: #f97316;
}

.entry-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 92rpx;
  height: 92rpx;
  margin-right: 22rpx;
  flex: 0 0 92rpx;
  border-radius: 26rpx;
  background: #eff6ff;
}

.tone-practice .entry-icon-wrap {
  background: #ecfdf5;
}

.tone-wrong .entry-icon-wrap {
  background: #fff7ed;
}

.entry-icon {
  width: 58rpx;
  height: 58rpx;
}

.entry-copy {
  flex: 1;
  min-width: 0;
}

.entry-head {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.entry-title {
  font-size: 30rpx;
  line-height: 1.2;
  color: #172554;
  font-weight: 800;
}

.entry-meta {
  padding: 5rpx 12rpx;
  border-radius: 999rpx;
  font-size: 20rpx;
  line-height: 1.2;
  font-weight: 700;
  color: #2563eb;
  background: rgba(37, 99, 235, 0.08);
}

.tone-practice .entry-meta {
  color: #0f766e;
  background: rgba(15, 118, 110, 0.09);
}

.tone-wrong .entry-meta {
  color: #ea580c;
  background: rgba(249, 115, 22, 0.1);
}

.entry-sub {
  display: block;
  margin-top: 12rpx;
  font-size: 23rpx;
  line-height: 1.5;
  color: #64748b;
}

.entry-arrow {
  position: absolute;
  right: 28rpx;
  top: 50%;
  transform: translateY(-50%);
  font-size: 42rpx;
  line-height: 1;
  color: #94a3b8;
}
</style>
