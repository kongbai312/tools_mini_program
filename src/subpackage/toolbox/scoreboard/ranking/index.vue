<template>
  <view class="sb-page">
    <PageHeader :title="leaderboard.length ? '排行榜' : '跨房间总榜'" tone="paper" compact />

    <scroll-view class="sb-scroll" scroll-y>
      <!-- 生成总榜后的排行榜 -->
      <view v-if="leaderboard.length" class="result-view">
        <view class="segment-switch">
          <view
            v-for="item in types"
            :key="item.value"
            class="segment"
            :class="{ 'segment--active': selectedType === item.value }"
            @tap="switchType(item.value)"
          >
            <text class="segment-text">{{ item.name }}榜</text>
          </view>
        </view>

        <view class="board-card">
          <view class="board-head">
            <text class="board-col board-col--rank">排名</text>
            <text class="board-col board-col--player">玩家</text>
            <text class="board-col board-col--score">总分</text>
            <text class="board-col board-col--win">胜负局</text>
            <text class="board-col board-col--rate">胜率</text>
          </view>
          <view
            v-for="(item, index) in leaderboard"
            :key="item.name"
            class="board-row"
          >
            <view class="board-rank" :class="rankClass(index)">
              <text>{{ index + 1 }}</text>
            </view>
            <text class="board-player">{{ item.name }}</text>
            <text class="board-score">{{ item.score }}</text>
            <text class="board-win" :class="{ 'board-win--zero': item.wins === item.losses }">{{ winLossText(item) }}</text>
            <text class="board-rate">{{ item.winRate }}%</text>
          </view>
        </view>

        <view class="board-empty">
          <image class="board-empty-icon" :src="ICONS.trophyEmpty" mode="aspectFit" />
          <text class="board-empty-text">暂无更多数据</text>
        </view>
      </view>

      <!-- 跨房间总榜：选择房间 -->
      <view v-else class="build-view">
        <view class="segment-switch">
          <view
            v-for="item in types"
            :key="item.value"
            class="segment"
            :class="{ 'segment--active': selectedType === item.value }"
            @tap="switchType(item.value)"
          >
            <text class="segment-text">{{ item.name }}</text>
            <text class="segment-sub">{{ roomCountFor(item.value) }} 个房间</text>
          </view>
        </view>

        <view class="panel">
          <view class="panel-header">
            <view class="panel-heading">
              <text class="panel-title">选择{{ selectedTypeName }}房间</text>
              <text class="panel-tip">至少选择 2 个，最多 20 个</text>
            </view>
            <view class="panel-actions">
              <view class="selected-pill">
                <text class="selected-pill-label">已选</text>
                <text class="selected-pill-count">{{ selectedCount }}</text>
              </view>
              <text v-if="filteredRooms.length" class="select-all" @tap="toggleSelectAll">
                {{ allFilteredSelected ? '清空' : '全选' }}
              </text>
            </view>
          </view>

          <view v-if="store.myRoomsLoading" class="panel-empty">
            <text class="panel-empty-text">加载中...</text>
          </view>
          <view v-else-if="!filteredRooms.length" class="panel-empty">
            <text class="panel-empty-text">暂无{{ selectedTypeName }}房间</text>
          </view>
          <view v-else>
            <view
              v-for="room in filteredRooms"
              :key="room.roomNo"
              class="room-row"
              @tap="toggleRoom(room.roomNo)"
            >
              <view class="check-box" :class="{ 'check-box--on': isRoomSelected(room.roomNo) }">
                <view v-if="isRoomSelected(room.roomNo)" class="check-mark" />
              </view>
              <view class="room-main">
                <view class="room-title-line">
                  <text class="room-title">{{ room.title }}</text>
                  <text class="room-tag">{{ roleText(room.role) }}</text>
                </view>
                <text class="room-meta">房间号：{{ room.roomNo }} · {{ room.playersCount }} 人 · 已结算 {{ room.recordsCount }} 局</text>
              </view>
              <view class="chevron-right" />
            </view>
          </view>

          <button class="primary-btn" :disabled="!canBuild || building" @tap="buildRanking">
            {{ building ? '生成中' : '生成总榜' }}
          </button>
        </view>

        <view class="panel hint-panel">
          <text class="hint-title">排行榜待生成</text>
          <image class="hint-icon" :src="ICONS.docClock" mode="aspectFit" />
          <text class="hint-text">选择 2 个以上房间后查看总榜</text>
        </view>

        <text v-if="store.errorMessage" class="error-text">{{ store.errorMessage }}</text>
      </view>

      <view class="scroll-tail" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useScoreboardStore, type ScoreRole, type ScoreboardType } from '@/store/scoreboard'
import {
  buildScoreboardLeaderboard,
  type ScoreboardLeaderboardItem,
} from '@/utils/scoreboardCore'

const store = useScoreboardStore()
const ICONS = {
  trophyEmpty: '/subpackage/toolbox/static/imgs/scoreboard/sb-trophy-empty.svg',
  docClock: '/subpackage/toolbox/static/imgs/scoreboard/sb-doc-clock.svg',
}
const selectedType = ref<ScoreboardType>('mahjong')
const selectedRoomNos = ref<string[]>([])
const leaderboard = ref<ScoreboardLeaderboardItem[]>([])
const building = ref(false)

const types: { value: ScoreboardType; name: string }[] = [
  { value: 'mahjong', name: '麻将' },
  { value: 'general', name: '通用' },
]

onShow(() => {
  void loadMyRooms()
})

async function loadMyRooms() {
  try {
    await store.loadMyRooms()
  } catch (error) {
    showToast(error instanceof Error ? error.message : '加载房间列表失败')
  }
}

const selectedTypeName = computed(() => selectedType.value === 'mahjong' ? '麻将' : '通用')
const filteredRooms = computed(() => {
  return store.myRooms.filter((room) => room.type === selectedType.value)
})
const selectedCount = computed(() => selectedRoomNos.value.length)
const canBuild = computed(() => selectedCount.value >= 2)
const allFilteredSelected = computed(() => {
  return Boolean(filteredRooms.value.length) && filteredRooms.value.every((room) => selectedRoomNos.value.includes(room.roomNo))
})

function roomCountFor(type: ScoreboardType) {
  return store.myRooms.filter((room) => room.type === type).length
}

function switchType(type: ScoreboardType) {
  if (selectedType.value === type) return
  selectedType.value = type
  selectedRoomNos.value = []
  leaderboard.value = []
}

function isRoomSelected(roomNo: string) {
  return selectedRoomNos.value.includes(roomNo)
}

function toggleRoom(roomNo: string) {
  if (isRoomSelected(roomNo)) {
    selectedRoomNos.value = selectedRoomNos.value.filter((item) => item !== roomNo)
    return
  }
  if (selectedRoomNos.value.length >= 20) {
    showToast('一次最多选择 20 个房间')
    return
  }
  selectedRoomNos.value = [...selectedRoomNos.value, roomNo]
}

function toggleSelectAll() {
  if (allFilteredSelected.value) {
    selectedRoomNos.value = []
    return
  }
  selectedRoomNos.value = filteredRooms.value.slice(0, 20).map((room) => room.roomNo)
}

async function buildRanking() {
  if (!canBuild.value || building.value) return
  building.value = true
  try {
    const rooms = await store.loadRankingRooms(selectedType.value, selectedRoomNos.value)
    leaderboard.value = buildScoreboardLeaderboard(rooms)
    if (!leaderboard.value.length) showToast('选中房间暂无玩家')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '生成总榜失败')
  } finally {
    building.value = false
  }
}

function rankClass(index: number) {
  if (index === 0) return 'board-rank--gold'
  if (index === 1) return 'board-rank--silver'
  if (index === 2) return 'board-rank--bronze'
  return 'board-rank--plain'
}

function winLossText(item: ScoreboardLeaderboardItem) {
  const diff = item.wins - item.losses
  return diff > 0 ? `+${diff}` : `${diff}`
}

function roleText(role: ScoreRole) {
  if (role === 'owner') return '我创建'
  if (role === 'scorer') return '记分员'
  return '已参与'
}

function showToast(message: string) {
  uni.showToast({ title: message, icon: 'none', duration: 1400 })
}
</script>

<style lang="scss" scoped>
$green: #1b5e3b;
$ink: #1f2937;
$muted: #667280;
$page: #f8f7f2;
$line: #ecefe8;
$orange: #ff6b30;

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

.segment-switch {
  padding: 8rpx;
  border-radius: 999rpx;
  background: #f0f1ec;
  display: flex;
}

.segment {
  flex: 1;
  min-width: 0;
  height: 108rpx;
  border-radius: 999rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.segment--active {
  background: $green;
  box-shadow: 0 4rpx 12rpx rgba(27, 94, 59, 0.16);
}

.segment-text {
  font-size: 30rpx;
  line-height: 1.2;
  font-weight: 700;
  color: $muted;
}

.segment-sub {
  margin-top: 6rpx;
  font-size: 20rpx;
  line-height: 1.2;
  color: #9aa59d;
}

.segment--active .segment-text,
.segment--active .segment-sub {
  color: #fff;
}

.segment--active .segment-sub {
  opacity: 0.82;
}

.panel {
  margin-top: 24rpx;
  padding: 26rpx 24rpx 24rpx;
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 6rpx 18rpx rgba(31, 41, 55, 0.04);
}

.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}

.panel-heading {
  display: flex;
  flex-direction: column;
}

.panel-title {
  font-size: 30rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.panel-tip {
  margin-top: 8rpx;
  font-size: 21rpx;
  line-height: 1.3;
  color: $muted;
}

.panel-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding-top: 4rpx;
}

.selected-pill {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.selected-pill-label,
.selected-pill-count {
  font-size: 22rpx;
  font-weight: 700;
  color: $green;
}

.select-all {
  font-size: 22rpx;
  font-weight: 700;
  color: $green;
}

.panel-empty {
  padding: 48rpx 0;
  text-align: center;
}

.panel-empty-text {
  font-size: 24rpx;
  color: $muted;
}

.room-row {
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f0f2ed;
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.check-box {
  width: 36rpx;
  height: 36rpx;
  flex-shrink: 0;
  border-radius: 10rpx;
  background: #fff;
  border: 2rpx solid #cfd8d0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.check-box--on {
  background: $green;
  border-color: $green;
}

.check-mark {
  width: 16rpx;
  height: 9rpx;
  border-left: 3rpx solid #fff;
  border-bottom: 3rpx solid #fff;
  transform: rotate(-45deg) translate(1rpx, -2rpx);
}

.room-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.room-title-line {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.room-title {
  font-size: 28rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.room-tag {
  padding: 4rpx 12rpx;
  border-radius: 999rpx;
  background: #eaf5e6;
  font-size: 19rpx;
  line-height: 1.3;
  color: $green;
}

.room-meta {
  margin-top: 8rpx;
  font-size: 21rpx;
  line-height: 1.3;
  color: $muted;
}

.chevron-right {
  width: 13rpx;
  height: 13rpx;
  flex-shrink: 0;
  border-top: 3rpx solid #b3bdb5;
  border-right: 3rpx solid #b3bdb5;
  transform: rotate(45deg);
}

.primary-btn {
  position: relative;
  width: 100%;
  height: 92rpx;
  margin: 26rpx 0 0;
  padding: 0;
  border-radius: 999rpx;
  background: $green;
  color: #fff;
  font-size: 28rpx;
  font-weight: 700;
  line-height: 92rpx;
  text-align: center;
}

.primary-btn::after {
  border: none;
}

.primary-btn[disabled] {
  opacity: 0.55;
}

.hint-panel {
  padding: 26rpx 24rpx 36rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hint-title {
  align-self: flex-start;
  font-size: 30rpx;
  font-weight: 700;
  color: $ink;
}

.hint-icon {
  width: 160rpx;
  height: 160rpx;
  margin: 16rpx 0 12rpx;
}

.hint-text {
  font-size: 24rpx;
  color: $muted;
}

.error-text {
  display: block;
  margin-top: 20rpx;
  font-size: 22rpx;
  color: $orange;
}

/* 生成结果：排行榜 */
.result-view,
.build-view {
  padding-top: 8rpx;
}

.board-card {
  margin-top: 24rpx;
  border-radius: 24rpx;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 6rpx 18rpx rgba(31, 41, 55, 0.04);
}

.board-head {
  height: 76rpx;
  padding: 0 20rpx;
  background: #f7f7f3;
  display: flex;
  align-items: center;
}

.board-col {
  font-size: 21rpx;
  font-weight: 700;
  color: $muted;
}

.board-col--rank {
  width: 88rpx;
}

.board-col--player {
  flex: 1;
  min-width: 0;
}

.board-col--score {
  width: 88rpx;
  text-align: center;
}

.board-col--win {
  width: 108rpx;
  text-align: center;
}

.board-col--rate {
  width: 96rpx;
  text-align: right;
}

.board-row {
  height: 92rpx;
  margin: 0 20rpx;
  border-bottom: 1rpx solid #f0f2ed;
  display: flex;
  align-items: center;
}

.board-row:last-child {
  border-bottom: none;
}

.board-rank {
  width: 44rpx;
  height: 44rpx;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: 700;
  color: #fff;
}

.board-rank--gold {
  background: #f5ad33;
}

.board-rank--silver {
  background: #b9bec2;
}

.board-rank--bronze {
  background: #cd8b5a;
}

.board-rank--plain {
  background: transparent;
  color: $muted;
}

.board-player {
  flex: 1;
  min-width: 0;
  margin-left: 16rpx;
  font-size: 27rpx;
  font-weight: 700;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.board-score {
  width: 88rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 700;
  color: $ink;
}

.board-win {
  width: 108rpx;
  text-align: center;
  font-size: 24rpx;
  font-weight: 700;
  color: $orange;
}

.board-win--zero {
  color: $muted;
}

.board-rate {
  width: 96rpx;
  text-align: right;
  font-size: 24rpx;
  font-weight: 600;
  color: $ink;
}

.board-empty {
  padding: 56rpx 0 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.board-empty-icon {
  width: 200rpx;
  height: 200rpx;
}

.board-empty-text {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #9aa59d;
}

.scroll-tail {
  height: 48rpx;
}
</style>
