<template>
  <view class="sb-page">
    <PageHeader title="计分器" tone="paper" compact />

    <scroll-view class="sb-scroll" scroll-y>
      <view class="hero-card">
        <view class="hero-left">
          <image class="hero-icon" :src="ICONS.live" mode="aspectFit" />
          <view class="hero-copy">
            <text class="hero-title">实时房间计分</text>
            <text class="hero-sub">房主授权记分，多台手机同步查看</text>
          </view>
        </view>
        <view class="sync-pill">
          <text class="sync-text">云同步</text>
          <view class="sync-dot" />
        </view>
      </view>

      <view class="section-title">选择类型</view>
      <view class="type-grid">
        <view
          v-for="item in types"
          :key="item.value"
          class="type-card"
          :class="{ 'type-card--active': selectedType === item.value }"
          @tap="selectedType = item.value"
        >
          <image class="type-icon" :src="item.icon" mode="aspectFit" />
          <view v-if="selectedType === item.value" class="type-check">
            <view class="type-check-mark" />
          </view>
          <text class="type-name">{{ item.name }}</text>
          <text class="type-desc">{{ item.desc }}</text>
        </view>
      </view>

      <view class="section-title">我的昵称</view>
      <view class="field-card">
        <image class="field-icon" :src="ICONS.user" mode="aspectFit" />
        <input
          v-model="nickname"
          class="field-input"
          maxlength="12"
          placeholder="创建或加入房间时显示"
          placeholder-class="field-placeholder"
        />
      </view>

      <button class="primary-btn" :disabled="actionBusy" @tap="createRoom">
        <text class="primary-btn-plus">＋</text>
        <text class="primary-btn-text">创建房间</text>
        <view v-if="creating" class="btn-spinner" />
      </button>

      <view class="join-row">
        <view class="field-card field-card--join">
          <image class="field-icon" :src="ICONS.grid" mode="aspectFit" />
          <input
            v-model="roomNo"
            class="field-input"
            maxlength="6"
            type="number"
            placeholder="输入 6 位房间号"
            placeholder-class="field-placeholder"
          />
        </view>
        <button class="join-btn" :disabled="actionBusy" @tap="joinRoom">
          <text class="join-btn-text">进入</text>
          <view v-if="joining" class="btn-spinner btn-spinner--light" />
        </button>
      </view>

      <view class="rank-entry" @tap="openMyLeaderboard">
        <image class="rank-entry-icon" :src="ICONS.trophy" mode="aspectFit" />
        <view class="rank-entry-main">
          <text class="rank-entry-title">我的排行榜</text>
          <text class="rank-entry-desc">选择同类型多个房间，汇总总分、胜负局和胜率</text>
        </view>
        <view class="rank-entry-action">
          <text>进入</text>
          <view class="chevron-right" />
        </view>
      </view>

      <view v-if="store.recentRooms.length" class="room-group room-group--recent">
        <view class="entry-card" @tap="toggleRecentExpanded">
          <image class="entry-card-icon" :src="ICONS.history" mode="aspectFit" />
          <view class="entry-card-main">
            <text class="entry-card-title">最近进入的房间</text>
            <text class="entry-card-desc">快速回到上次进入的房间</text>
          </view>
          <view class="entry-card-action">
            <text>{{ recentExpanded ? '收起' : '展开' }}</text>
            <view class="entry-chevron" :class="{ 'entry-chevron--up': recentExpanded }" />
          </view>
        </view>
        <view v-if="recentExpanded" class="room-card">
          <view
            v-for="room in store.recentRooms"
            :key="room.roomNo"
            class="owned-room recent-room"
            @tap="openRecentRoom(room.roomNo)"
          >
            <view class="owned-room-head">
              <view class="owned-room-icon">
                <image :src="room.type === 'mahjong' ? ICONS.mahjong : ICONS.calculator" mode="aspectFit" />
              </view>
              <view class="owned-room-main">
                <text class="owned-room-title">{{ room.title }}</text>
                <text class="owned-room-desc">{{ room.roomNo }} · {{ room.type === 'mahjong' ? '麻将' : '通用' }} · {{ room.playersCount }} 人</text>
              </view>
            </view>
            <view class="owned-room-foot">
              <view class="owned-room-meta">
                <text class="meta-label">房间号</text>
                <text class="meta-value">{{ room.roomNo }}</text>
              </view>
              <view class="owned-room-meta">
                <text class="meta-label">最近访问</text>
                <text class="meta-value">{{ formatDate(room.visitedAt) }}</text>
              </view>
              <view class="owned-room-btns">
                <text class="mini-btn mini-btn--green" @tap.stop="openRecentRoom(room.roomNo)">进入房间</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="room-group room-group--owned">
        <view class="entry-card" @tap="toggleOwnedExpanded">
          <image class="entry-card-icon" :src="ICONS.house" mode="aspectFit" />
          <view class="entry-card-main">
            <text class="entry-card-title">我创建的房间</text>
            <text class="entry-card-desc">{{ ownedRoomsSummary }}</text>
          </view>
          <view class="entry-card-action">
            <text>{{ ownedExpanded ? '收起' : '展开' }}</text>
            <view class="entry-chevron" :class="{ 'entry-chevron--up': ownedExpanded }" />
          </view>
        </view>

        <view v-if="ownedExpanded" class="room-card">
          <view v-if="store.ownedRoomsLoading" class="room-empty">
            <text class="room-empty-text">加载中...</text>
          </view>
          <view v-else-if="!store.ownedRooms.length" class="room-empty">
            <text class="room-empty-text">暂无创建过的房间</text>
          </view>
          <view v-for="room in store.ownedRooms" :key="room.roomNo" class="owned-room">
            <view class="owned-room-head">
              <view class="owned-room-icon">
                <image :src="ICONS.mahjong" mode="aspectFit" />
              </view>
              <view class="owned-room-main">
                <text class="owned-room-title">{{ room.title }}</text>
                <text class="owned-room-desc">{{ ownedRoomsSummary }}</text>
              </view>
            </view>
            <view class="owned-room-foot">
              <view class="owned-room-meta">
                <text class="meta-label">房间号</text>
                <text class="meta-value">{{ room.roomNo }}</text>
              </view>
              <view class="owned-room-meta">
                <text class="meta-label">创建时间</text>
                <text class="meta-value">{{ formatDateTime(room.createdAt) }}</text>
              </view>
              <view class="owned-room-btns">
                <text class="mini-btn mini-btn--green" @tap.stop="openOwnedRoom(room.roomNo)">进入管理</text>
                <text class="mini-btn mini-btn--red" @tap.stop="confirmDeleteRoom(room.roomNo)">删除</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <text v-if="store.errorMessage" class="error-text">{{ store.errorMessage }}</text>
      <view class="scroll-tail" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../shiguangxu/components/PageHeader.vue'
import { useScoreboardStore, type ScoreboardType } from '@/store/scoreboard'

const store = useScoreboardStore()
// SVG 资源统一在这里声明，避免模板中的绝对路径被 Vite 当作模块引用。
const ICONS = {
  live: '/subpackage/toolbox/static/imgs/scoreboard/sb-live.svg',
  user: '/subpackage/toolbox/static/imgs/scoreboard/sb-user.svg',
  grid: '/subpackage/toolbox/static/imgs/scoreboard/sb-grid.svg',
  trophy: '/subpackage/toolbox/static/imgs/scoreboard/sb-trophy.svg',
  mahjong: '/subpackage/toolbox/static/imgs/scoreboard/sb-mahjong.svg',
  calculator: '/subpackage/toolbox/static/imgs/scoreboard/sb-calculator.svg',
  history: '/subpackage/toolbox/static/imgs/scoreboard/sb-history.svg',
  house: '/subpackage/toolbox/static/imgs/scoreboard/sb-house.svg',
}
// selectedType 决定创建房间时使用麻将模式还是通用模式。
const selectedType = ref<ScoreboardType>('mahjong')
// nickname 会保存到本地，下次进入计分器自动带出。
const nickname = ref(store.getSavedNickname())
// 用户手动输入的 6 位房间号。
const roomNo = ref('')
const creating = ref(false)
const joining = ref(false)
const recentExpanded = ref(false)
const ownedExpanded = ref(true)
const actionBusy = computed(() => creating.value || joining.value)
const ownedRoomsSummary = computed(() => {
  if (store.ownedRoomsLoading) return '正在同步你创建的房间'
  if (!store.ownedRooms.length) return '暂无创建过的房间'
  return `共 ${store.ownedRooms.length} 个，可进入管理或删除`
})

onShow(() => {
  // 每次回到首页都刷新历史和房主房间，保证快捷入口尽量新。
  store.loadRecentRooms()
  void loadOwnedRooms()
})

const types: { value: ScoreboardType; name: string; desc: string; icon: string }[] = [
  {
    value: 'mahjong',
    name: '麻将计分',
    desc: '默认 4 人，每局总分归零',
    icon: ICONS.mahjong,
  },
  {
    value: 'general',
    name: '通用计分',
    desc: '最多 50 人，自由加减分',
    icon: ICONS.calculator,
  },
]

function showError(message: string) {
  uni.showToast({ title: message, icon: 'none', duration: 1400 })
}

async function loadOwnedRooms() {
  await store.loadOwnedRooms()
}

function openOwnedRoom(value: string) {
  uni.navigateTo({ url: `/subpackage/toolbox/scoreboard/room/index?roomNo=${value}` })
}

// 历史房间是本地快捷入口，真正能否进入仍由房间页 loadRoom 校验。
function openRecentRoom(value: string) {
  roomNo.value = value
  uni.navigateTo({ url: `/subpackage/toolbox/scoreboard/room/index?roomNo=${value}` })
}

function toggleRecentExpanded() {
  recentExpanded.value = !recentExpanded.value
}

function toggleOwnedExpanded() {
  ownedExpanded.value = !ownedExpanded.value
}

function openMyLeaderboard() {
  uni.navigateTo({
    url: '/subpackage/toolbox/scoreboard/ranking/index',
    fail: (error) => {
      showError(error.errMsg || '排行榜页面暂时无法打开')
    },
  })
}

function formatDate(timestamp: number) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hours = `${date.getHours()}`.padStart(2, '0')
  const minutes = `${date.getMinutes()}`.padStart(2, '0')
  const seconds = `${date.getSeconds()}`.padStart(2, '0')
  return `${month}-${day} ${hours}:${minutes}:${seconds}`
}

function formatDateTime(timestamp: number) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hours = `${date.getHours()}`.padStart(2, '0')
  const minutes = `${date.getMinutes()}`.padStart(2, '0')
  return `${year}/${month}/${day} ${hours}:${minutes}`
}

function confirmDeleteRoom(value: string) {
  uni.showModal({
    title: '删除房间',
    content: `确定删除房间 ${value} 吗？删除后其他人不能再进入。`,
    confirmText: '删除',
    confirmColor: '#DC2626',
    success: (res) => {
      if (!res.confirm) return
      void deleteRoom(value)
    },
  })
}

async function deleteRoom(value: string) {
  try {
    await store.deleteOwnedRoom(value)
    showError('已删除房间')
  } catch (error) {
    showError(error instanceof Error ? error.message : '删除房间失败')
  }
}

async function createRoom() {
  if (actionBusy.value) return
  creating.value = true
  try {
    const room = await store.createRoom(selectedType.value, nickname.value)
    uni.navigateTo({ url: `/subpackage/toolbox/scoreboard/room/index?roomNo=${room.roomNo}` })
  } catch (error) {
    showError(error instanceof Error ? error.message : '创建房间失败')
  } finally {
    creating.value = false
  }
}

async function joinRoom() {
  if (actionBusy.value) return
  const value = roomNo.value.trim()
  if (!/^\d{6}$/.test(value)) {
    showError('请输入 6 位房间号')
    return
  }
  joining.value = true
  try {
    const room = await store.joinRoom(value, nickname.value)
    uni.navigateTo({ url: `/subpackage/toolbox/scoreboard/room/index?roomNo=${room.roomNo}` })
  } catch (error) {
    showError(error instanceof Error ? error.message : '进入房间失败')
  } finally {
    joining.value = false
  }
}
</script>

<style lang="scss" scoped>
$green: #1b5e3b;
$green-deep: #144a2e;
$ink: #1f2937;
$muted: #667280;
$page: #f8f7f2;
$line: #ecefe8;

.sb-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $page;
}

.sb-scroll {
  flex: 1;
  min-height: 0;
  padding: 8rpx 24rpx 0;
  box-sizing: border-box;
}

.hero-card {
  padding: 28rpx 26rpx;
  border-radius: 24rpx;
  background: $green;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.hero-left {
  display: flex;
  align-items: flex-start;
  gap: 18rpx;
  min-width: 0;
}

.hero-icon {
  width: 72rpx;
  height: 72rpx;
  flex-shrink: 0;
  margin-top: 2rpx;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.hero-title {
  font-size: 34rpx;
  line-height: 1.2;
  font-weight: 700;
  color: #fff;
}

.hero-sub {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.72);
}

.sync-pill {
  flex-shrink: 0;
  margin-left: 12rpx;
  padding: 10rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.14);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.sync-text {
  font-size: 20rpx;
  color: #fff;
}

.sync-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #b8f58f;
}

.section-title {
  margin: 30rpx 2rpx 16rpx;
  font-size: 28rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.type-grid {
  display: flex;
  gap: 20rpx;
}

.type-card {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 220rpx;
  padding: 24rpx 16rpx 20rpx;
  box-sizing: border-box;
  border-radius: 24rpx;
  background: #fff;
  border: 2rpx solid transparent;
  box-shadow: 0 6rpx 18rpx rgba(31, 41, 55, 0.04);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.type-card--active {
  border-color: $green;
  background: #f7fbf6;
}

.type-icon {
  width: 76rpx;
  height: 76rpx;
}

.type-check {
  position: absolute;
  top: -2rpx;
  right: -2rpx;
  width: 40rpx;
  height: 40rpx;
  border-radius: 0 22rpx 0 22rpx;
  background: $green;
  display: flex;
  align-items: center;
  justify-content: center;
}

.type-check-mark {
  width: 16rpx;
  height: 9rpx;
  border-left: 3rpx solid #fff;
  border-bottom: 3rpx solid #fff;
  transform: rotate(-45deg) translate(1rpx, -2rpx);
}

.type-name {
  margin-top: 14rpx;
  font-size: 30rpx;
  line-height: 1.2;
  font-weight: 700;
  color: $ink;
}

.type-desc {
  margin-top: 10rpx;
  font-size: 20rpx;
  line-height: 1.3;
  color: $muted;
  text-align: center;
}

.field-card {
  height: 96rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  border-radius: 20rpx;
  background: #fff;
  border: 1rpx solid $line;
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.field-card--join {
  flex: 1;
  min-width: 0;
}

.field-icon {
  width: 40rpx;
  height: 40rpx;
  flex-shrink: 0;
}

.field-input {
  flex: 1;
  min-width: 0;
  height: 96rpx;
  font-size: 26rpx;
  color: $ink;
}

.field-placeholder {
  color: #a0aaa3;
  font-size: 25rpx;
}

.primary-btn,
.join-btn {
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $green;
  border-radius: 999rpx;
  color: #fff;
}

.primary-btn {
  position: relative;
  width: 100%;
  height: 96rpx;
  margin-top: 28rpx;
  border-radius: 999rpx;
}

.primary-btn-plus {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-100%, -50%);
  margin-left: -70rpx;
  font-size: 44rpx;
  font-weight: 500;
  color: #fff;
}

.primary-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}

.primary-btn::after,
.join-btn::after {
  border: none;
}

.join-row {
  display: flex;
  gap: 16rpx;
  margin-top: 20rpx;
}

.join-btn {
  position: relative;
  width: 172rpx;
  height: 96rpx;
  flex-shrink: 0;
  border-radius: 30rpx;
}

.join-btn-text {
  font-size: 30rpx;
  font-weight: 700;
}

.btn-spinner {
  position: absolute;
  right: 28rpx;
  top: 50%;
  width: 26rpx;
  height: 26rpx;
  margin-top: -13rpx;
  border: 3rpx solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: sb-spin 0.8s linear infinite;
}

@keyframes sb-spin {
  to {
    transform: rotate(360deg);
  }
}

.rank-entry {
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 24rpx;
  background: #fff7e8;
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.rank-entry-icon {
  width: 56rpx;
  height: 56rpx;
  flex-shrink: 0;
}

.rank-entry-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.rank-entry-title {
  font-size: 30rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.rank-entry-desc {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.4;
  color: $muted;
}

.rank-entry-action {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: $green;
}

.chevron-right {
  width: 12rpx;
  height: 12rpx;
  margin-left: 10rpx;
  border-top: 3rpx solid $green;
  border-right: 3rpx solid $green;
  transform: rotate(45deg);
}

.room-group {
  margin-top: 24rpx;
  border-radius: 24rpx;
  overflow: hidden;
}

.room-group--recent {
  background: #eaf2f8;
}

.room-group--owned {
  background: #eaf5eb;
}

.entry-card {
  padding: 24rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.entry-card-icon {
  width: 56rpx;
  height: 56rpx;
  flex-shrink: 0;
}

.entry-card-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.entry-card-title {
  font-size: 30rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.entry-card-desc {
  margin-top: 8rpx;
  font-size: 20rpx;
  line-height: 1.4;
  color: $muted;
}

.entry-card-action {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: $green;
}

.entry-chevron {
  width: 12rpx;
  height: 12rpx;
  margin-left: 10rpx;
  border-right: 3rpx solid $green;
  border-bottom: 3rpx solid $green;
  transform: rotate(45deg);
}

.entry-chevron--up {
  transform: rotate(-135deg);
}

.room-card {
  margin: 0 16rpx 16rpx;
  padding: 22rpx 24rpx;
  border-radius: 20rpx;
  background: #fff;
  box-shadow: 0 6rpx 18rpx rgba(31, 41, 55, 0.04);
}

.room-empty {
  padding: 36rpx 0;
  text-align: center;
}

.room-empty-text {
  font-size: 24rpx;
  color: $muted;
}

.owned-room + .owned-room,
.recent-room + .recent-room {
  margin-top: 22rpx;
  padding-top: 22rpx;
  border-top: 1rpx solid #f0f2ed;
}

.owned-room-head {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.owned-room-icon {
  width: 76rpx;
  height: 76rpx;
  flex-shrink: 0;
  border-radius: 16rpx;
  background: $green;
  display: flex;
  align-items: center;
  justify-content: center;
}

.owned-room-icon image {
  width: 60rpx;
  height: 60rpx;
}

.owned-room-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.owned-room-title {
  font-size: 28rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.owned-room-desc {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: $muted;
}

.owned-room-foot {
  margin-top: 22rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #f0f2ed;
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 12rpx 28rpx;
}

.owned-room-meta {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.meta-label {
  font-size: 20rpx;
  color: $muted;
}

.meta-value {
  font-size: 24rpx;
  font-weight: 700;
  color: $ink;
}

.owned-room-btns {
  margin-left: auto;
  display: flex;
  gap: 12rpx;
}

.mini-btn {
  padding: 12rpx 20rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  line-height: 1.2;
  white-space: nowrap;
}

.mini-btn--green {
  color: $green;
  background: #eef7ec;
  border: 1rpx solid #cfe4cb;
}

.mini-btn--red {
  color: #e0614b;
  background: #fff1ee;
  border: 1rpx solid #f8d7d0;
}

.error-text {
  display: block;
  margin-top: 20rpx;
  font-size: 22rpx;
  color: #e0614b;
}

.scroll-tail {
  height: 48rpx;
}
</style>
