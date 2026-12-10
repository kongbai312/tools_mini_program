<template>
  <view class="sb-page">
    <PageHeader title="计分房间" tone="paper" compact />

    <scroll-view class="sb-scroll" scroll-y>
      <view v-if="room" class="room-hero">
        <view class="role-pill role-pill--hero">
          <text class="role-pill-text">{{ roleText }}</text>
        </view>
        <view class="room-number-block">
          <view class="room-number-line">
            <text class="room-number">{{ room.roomNo }}</text>
            <view class="copy-wrap" @tap.stop="copyRoomNo">
              <image class="copy-icon" :src="ICONS.copy" mode="aspectFit" />
            </view>
          </view>
          <text class="room-sub">{{ room.players.length }} 人 · 已结算 {{ room.records.length }} 局</text>
        </view>
        <image class="hero-tile" :src="ICONS.mahjong" mode="aspectFit" />
        <view class="room-mode">
          <view class="mode-line">
            <text class="mode-text">房间模式</text>
            <view class="chevron-right" />
          </view>
          <view class="mode-line">
            <text class="mode-text">{{ room.type === 'mahjong' ? '麻将模式' : '通用模式' }}</text>
            <view class="chevron-right" />
          </view>
        </view>
      </view>

      <view class="segment-switch">
        <view
          v-for="item in scoreTabs"
          :key="item.value"
          class="segment"
          :class="{ 'segment--active': scoreMode === item.value }"
          @tap="scoreMode = item.value"
        >
          <text class="segment-text">{{ item.label }}</text>
        </view>
      </view>

      <view v-if="room" class="panel rank-panel">
        <view
          v-for="(player, index) in sortedPlayers"
          :key="player.id"
          class="rank-row"
        >
          <view class="rank-badge" :class="rankBadgeClass(index)">
            <text>{{ index + 1 }}</text>
          </view>
          <image class="avatar" :src="ICONS.avatar" mode="aspectFit" />
          <view class="rank-main" @tap="editPlayerName(player)">
            <view class="rank-name-line">
              <text class="rank-name">{{ player.name }}</text>
              <text v-if="isOwnerPlayer(player)" class="owner-tag">房主</text>
            </view>
          </view>
          <text class="rank-score" :class="{ 'rank-score--minus': player.score < 0 }">{{ scoreText(player.score) }}</text>
          <image class="more-icon" :src="ICONS.more" mode="aspectFit" @tap.stop="editPlayerName(player)" />
        </view>
      </view>

      <view v-if="room && store.canEditScore" class="panel score-panel">
        <view v-if="scoreMode === 'fast'" class="fast-block">
          <view class="panel-header">
            <text class="panel-title">快速结算</text>
            <text class="panel-tip">按赢家 / 输家规则一键记分</text>
          </view>
          <view class="fast-rule-row">
            <view class="fast-field">
              <text class="fast-label">赢家</text>
              <input
                v-model="fastWinnerScore"
                class="fast-input"
                type="number"
                placeholder="6"
                placeholder-class="field-placeholder"
                @input="normalizeFastRuleInput('winner', $event)"
              />
            </view>
            <view class="fast-field">
              <text class="fast-label">输家</text>
              <input
                v-model="fastLoserScore"
                class="fast-input"
                type="number"
                placeholder="2"
                placeholder-class="field-placeholder"
                @input="normalizeFastRuleInput('loser', $event)"
              />
            </view>
            <button class="small-dark-btn" :disabled="fastSubmitting" @tap="submitFastSettlement">
              {{ fastSubmitting ? '结算中' : '快速结算' }}
            </button>
          </view>
          <view class="winner-list">
            <view
              v-for="player in room.players"
              :key="player.id"
              class="winner-chip"
              :class="{ 'winner-chip--active': selectedRoundWinnerId === player.id }"
              @tap="selectRoundWinner(player.id)"
            >
              <text class="winner-chip-text">{{ player.name }}</text>
            </view>
          </view>
          <text class="fast-summary">本局赢家：{{ selectedRoundWinnerName }}；快速结算按 +{{ fastWinnerScore || 0 }} / -{{ fastLoserScore || 0 }}，合计 {{ fastSettlementTotal }}</text>
        </view>

        <view v-else class="settle-block">
          <view class="panel-header">
            <text class="panel-title">{{ room.type === 'mahjong' ? '本局结算' : '快速记分' }}</text>
            <text class="panel-tip">合计 {{ changeTotal }}</text>
          </view>
          <view v-for="player in room.players" :key="player.id" class="change-row">
            <text class="player-pill" @tap="editPlayerName(player)">{{ player.name }}</text>
            <view
              class="step-btn"
              :class="{ 'step-btn--active': signFor(player.id) === 'minus' }"
              @tap="setSign(player.id, 'minus')"
            >
              <text>−</text>
            </view>
            <input
              v-model="draftChanges[player.id]"
              class="change-input"
              type="number"
              placeholder="0"
              placeholder-class="field-placeholder"
              @input="normalizeDraftScoreInput(player.id, $event)"
            />
            <view
              class="step-btn"
              :class="{ 'step-btn--active': signFor(player.id) === 'plus' }"
              @tap="setSign(player.id, 'plus')"
            >
              <text>+</text>
            </view>
          </view>
          <view class="tip-row">
            <image class="tip-icon" :src="ICONS.info" mode="aspectFit" />
            <text class="tip-text">可手动调整单个玩家的分数</text>
          </view>
          <input
            v-model="note"
            class="note-input"
            maxlength="30"
            placeholder="备注，可不填"
            placeholder-class="field-placeholder"
          />
        </view>

        <button v-if="scoreMode === 'settle'" class="primary-btn" @tap="submitScore">
          <text class="primary-check">✓</text>
          <text class="primary-btn-text">提交记分</text>
        </button>
      </view>

      <view v-if="room && (store.isOwner || store.canChangeSeat)" class="panel member-panel">
        <view class="panel-header">
          <text class="panel-title">房间成员</text>
          <text class="panel-tip">共 {{ visibleMembers.length }} / {{ room.players.length }} 人</text>
        </view>
        <view class="member-grid">
          <view
            v-for="member in visibleMembers"
            :key="member.memberKey"
            class="member-item"
            @tap="onMemberTap(member)"
          >
            <view class="member-avatar-wrap">
              <image class="member-avatar" :src="ICONS.avatar" mode="aspectFit" />
              <text v-if="member.role === 'owner'" class="member-owner-tag">房主</text>
            </view>
            <text class="member-name">{{ member.name }}</text>
          </view>
          <view v-if="store.isOwner" class="member-item" @tap="promptAddPlayer">
            <view class="member-avatar-wrap">
              <view class="member-avatar--empty">+</view>
            </view>
            <text class="member-name">添加玩家</text>
          </view>
        </view>
        <view class="member-actions">
          <picker
            v-if="primaryMember && canShowSeatPicker(primaryMember)"
            class="member-action-picker"
            mode="selector"
            :range="seatPickerLabels(primaryMember)"
            :value="seatPickerIndex(primaryMember)"
            @change="bindMemberSeat(primaryMember, $event)"
          >
            <view class="ghost-btn ghost-btn--green">
              {{ boundPlayerFor(primaryMember.memberKey) ? '换座' : '占位' }}
            </view>
          </picker>
          <button v-if="primaryMember && store.isOwner" class="ghost-btn" @tap="openMemberManage(primaryMember)">管理</button>
          <button v-if="store.isOwner" class="ghost-btn" @tap="promptAddPlayer">添加玩家</button>
        </view>
      </view>

      <view v-if="room" class="panel record-panel">
        <view class="panel-header">
          <text class="panel-title">操作记录</text>
          <text class="panel-tip">共 {{ room.records.length }} 条</text>
        </view>
        <view v-if="!room.records.length" class="record-empty">
          <text class="record-empty-text">还没有记分记录</text>
        </view>
        <view v-for="record in room.records" :key="record.id" class="record-row">
          <view class="record-main">
            <text class="record-title">{{ recordTitle(record) }}</text>
            <text class="record-time">{{ formatTime(record.createdAt) }}</text>
          </view>
          <text v-if="canUndo(record)" class="undo-btn" @tap="undoRecord(record)">撤销</text>
        </view>
      </view>

      <view v-if="store.errorMessage" class="error-block">
        <text class="error-text">{{ store.errorMessage }}</text>
      </view>

      <view class="scroll-tail" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import {
  useScoreboardStore,
  type ScoreChange,
  type ScoreMember,
  type ScorePlayer,
  type ScoreRecord,
} from '@/store/scoreboard'
import {
  buildFastSettlementChanges,
  buildPlayerRecordStats,
  canUndoScoreRecord,
  signedScoreDelta,
  validateScoreChanges,
  type ScoreSign,
} from '@/utils/scoreboardCore'

const store = useScoreboardStore()
const ICONS = {
  copy: '/subpackage/toolbox/static/imgs/scoreboard/sb-copy.svg',
  mahjong: '/subpackage/toolbox/static/imgs/scoreboard/sb-mahjong.svg',
  info: '/subpackage/toolbox/static/imgs/scoreboard/sb-info.svg',
  avatar: '/subpackage/toolbox/static/imgs/scoreboard/sb-avatar.svg',
  more: '/subpackage/toolbox/static/imgs/scoreboard/sb-more.svg',
}
const FAST_SETTLE_RULE_STORAGE_KEY = 'scoreboard_fast_settle_rule'
// 每个玩家本局输入的纯数字分数，正负号由 draftSigns 单独控制。
const draftChanges = reactive<Record<string, string>>({})
// 每个玩家本局输入的正负号，提交时和 draftChanges 合成 delta。
const draftSigns = reactive<Record<string, ScoreSign>>({})
const note = ref('')
const newPlayerName = ref('')
const fastWinnerScore = ref('6')
const fastLoserScore = ref('2')
const roundWinnerId = ref('')
const fastSubmitting = ref(false)
const scoreMode = ref<'settle' | 'fast'>('settle')
const scoreTabs = [
  { value: 'settle' as const, label: '本局结算' },
  { value: 'fast' as const, label: '快速结算' },
]

// 当前房间由 store 统一管理，房间页只做展示和交互。
const room = computed(() => store.room)

const primaryMember = computed(() => {
  return room.value?.members.find((member) => member.memberKey === store.currentMember?.memberKey)
    ?? visibleMembers.value[0]
    ?? null
})

const selectedRoundWinnerId = computed(() => {
  const players = room.value?.players ?? []
  if (players.some((player) => player.id === roundWinnerId.value)) return roundWinnerId.value
  return players[0]?.id ?? ''
})

const selectedRoundWinnerName = computed(() => {
  return room.value?.players.find((player) => player.id === selectedRoundWinnerId.value)?.name || '未选择'
})

const sortedPlayers = computed(() => {
  return [...(room.value?.players ?? [])].sort((a, b) => b.score - a.score)
})

const playerRecordStats = computed(() => {
  return buildPlayerRecordStats(room.value?.players ?? [], room.value?.records ?? [])
})

const visibleMembers = computed(() => {
  if (!room.value) return []
  if (store.isOwner) return room.value.members
  return store.currentMember ? [store.currentMember] : []
})

const roleText = computed(() => {
  if (store.currentRole === 'owner') return '房主'
  if (store.currentRole === 'scorer') return '记分员'
  return '观看'
})

// 计分区右上角合计，麻将模式用它提示本局总分是否归零。
const changeTotal = computed(() => {
  return room.value?.players.reduce((sum, player) => {
    return sum + signedScoreDelta(signFor(player.id), draftChanges[player.id] || '')
  }, 0) ?? 0
})

const fastSettlementTotal = computed(() => {
  if (!room.value) return 0
  return buildFastSettlementChanges(
    room.value.players,
    selectedRoundWinnerId.value,
    Number(fastWinnerScore.value || 0),
    Number(fastLoserScore.value || 0),
  ).reduce((sum, item) => sum + item.delta, 0)
})

onLoad((query) => {
  loadFastSettlementRule()
  const roomNo = typeof query?.roomNo === 'string' ? query.roomNo : ''
  if (roomNo) {
    void store.loadRoom(roomNo)
  }
})

onUnload(() => {
  store.stopWatching()
})

function toast(message: string) {
  uni.showToast({ title: message, icon: 'none', duration: 1400 })
}

function copyRoomNo() {
  if (!room.value) return
  uni.setClipboardData({ data: room.value.roomNo })
}

function signFor(playerId: string): ScoreSign {
  return draftSigns[playerId] ?? 'plus'
}

function setSign(playerId: string, sign: ScoreSign) {
  draftSigns[playerId] = sign
}

function toggleSign(playerId: string) {
  draftSigns[playerId] = signFor(playerId) === 'plus' ? 'minus' : 'plus'
}

function rankBadgeClass(index: number) {
  if (index === 0) return 'rank-badge--gold'
  if (index === 1) return 'rank-badge--silver'
  if (index === 2) return 'rank-badge--bronze'
  return 'rank-badge--plain'
}

function isOwnerPlayer(player: ScorePlayer) {
  return Boolean(player.memberKey && player.memberKey === room.value?.ownerMemberKey)
}

function scoreText(score: number) {
  return score > 0 ? `+${score}` : `${score}`
}

function normalizeDraftScoreInput(playerId: string, event: Event) {
  const value = (event as { detail?: { value?: string } }).detail?.value ?? ''
  draftChanges[playerId] = String(value).replace(/\D/g, '')
}

function loadFastSettlementRule() {
  const value = uni.getStorageSync(FAST_SETTLE_RULE_STORAGE_KEY) as { winner?: string; loser?: string } | ''
  if (!value || typeof value !== 'object') return
  fastWinnerScore.value = String(value.winner || '6').replace(/\D/g, '') || '6'
  fastLoserScore.value = String(value.loser || '2').replace(/\D/g, '') || '2'
}

function saveFastSettlementRule() {
  uni.setStorageSync(FAST_SETTLE_RULE_STORAGE_KEY, {
    winner: fastWinnerScore.value,
    loser: fastLoserScore.value,
  })
}

function normalizeFastRuleInput(type: 'winner' | 'loser', event: Event) {
  const value = (event as { detail?: { value?: string } }).detail?.value ?? ''
  const normalized = String(value).replace(/\D/g, '').slice(0, 5)
  if (type === 'winner') {
    fastWinnerScore.value = normalized
  } else {
    fastLoserScore.value = normalized
  }
  saveFastSettlementRule()
}

function selectRoundWinner(playerId: string) {
  roundWinnerId.value = playerId
}

function boundMemberName(memberKey?: string) {
  if (!memberKey) return ''
  return room.value?.members.find((member) => member.memberKey === memberKey)?.name ?? ''
}

function boundPlayerFor(memberKey: string) {
  return room.value?.players.find((player) => player.memberKey === memberKey) ?? null
}

function availableSeatOptions(member: ScoreMember) {
  return room.value?.players.filter((player) => {
    return !player.memberKey || player.memberKey === member.memberKey
  }) ?? []
}

// 换座列表只显示空座和自己当前座，不暴露别人已占的位置。
function seatPickerLabels(member: ScoreMember) {
  return availableSeatOptions(member).map((player) => (
    player.memberKey === member.memberKey ? `${player.name}（当前）` : player.name
  ))
}

function playerHint(player: ScorePlayer) {
  const stats = playerRecordStats.value[player.id]
  const totalGames = (stats?.wins ?? 0) + (stats?.losses ?? 0)
  const parts = totalGames
    ? [`胜 ${stats.wins} 负 ${stats.losses}`, `胜率 ${stats.winRate}%`]
    : ['暂无战绩']
  const memberName = boundMemberName(player.memberKey)
  if (memberName) parts.push(`占位：${memberName}`)
  if (store.isOwner) parts.push('点此改名')
  return parts.join(' · ')
}

function memberRoleText(member: ScoreMember) {
  const role = member.role === 'owner' ? '房主' : member.role === 'scorer' ? '记分员' : '观看者'
  const player = boundPlayerFor(member.memberKey)
  const permissions = member.canChangeSeat ? '可换座' : ''
  const seat = player ? `占位：${player.name}` : '未占位'
  return [role, seat, permissions].filter(Boolean).join(' · ')
}

function seatPickerIndex(member: ScoreMember) {
  const options = availableSeatOptions(member)
  const index = options.findIndex((player) => player.memberKey === member.memberKey)
  return index >= 0 ? index : 0
}

function canShowSeatPicker(member: ScoreMember) {
  const hasSeatOption = availableSeatOptions(member).length > 0
  return hasSeatOption && (store.isOwner || (store.canChangeSeat && store.currentMember?.memberKey === member.memberKey))
}

function onMemberTap(member: ScoreMember) {
  if (store.isOwner) openMemberManage(member)
}

// 根据输入框和正负号生成提交给云函数的 changes。
function buildChanges(): ScoreChange[] {
  if (!room.value) return []
  return room.value.players
    .map((player) => ({
      playerId: player.id,
      delta: signedScoreDelta(signFor(player.id), draftChanges[player.id] || ''),
    }))
    .filter((item) => item.delta !== 0)
}

async function submitScore() {
  if (!room.value) return
  const changes = buildChanges()
  const validation = validateScoreChanges(room.value.type, changes)
  if (validation) {
    toast(validation)
    return
  }

  try {
    await store.addRecord(changes, note.value, selectedRoundWinnerId.value)
    for (const key of Object.keys(draftChanges)) {
      draftChanges[key] = ''
      draftSigns[key] = 'plus'
    }
    note.value = ''
    toast('已记分')
  } catch (error) {
    toast(error instanceof Error ? error.message : '记分失败')
  }
}

async function submitFastSettlement() {
  if (!room.value || fastSubmitting.value) return
  const winner = room.value.players.find((player) => player.id === selectedRoundWinnerId.value)
  if (!winner) {
    toast('请选择赢家')
    return
  }

  const changes = buildFastSettlementChanges(
    room.value.players,
    winner.id,
    Number(fastWinnerScore.value || 0),
    Number(fastLoserScore.value || 0),
  )
  const validation = validateScoreChanges(room.value.type, changes)
  if (validation) {
    toast(validation)
    return
  }

  fastSubmitting.value = true
  try {
    saveFastSettlementRule()
    await store.addRecord(changes, `快速结算：${winner.name}`, winner.id)
    toast('已快速结算')
  } catch (error) {
    toast(error instanceof Error ? error.message : '快速结算失败')
  } finally {
    fastSubmitting.value = false
  }
}

function editPlayerName(player: ScorePlayer) {
  if (!store.isOwner) return
  ;(uni.showModal as any)({
    title: '修改玩家昵称',
    editable: true,
    placeholderText: '请输入玩家昵称',
    content: player.name,
    confirmText: '保存',
    success: (res: { confirm: boolean; content?: string }) => {
      if (!res.confirm) return
      void renamePlayer(player.id, res.content || '')
    },
  })
}

async function renamePlayer(playerId: string, name: string) {
  try {
    await store.renamePlayer(playerId, name)
    toast('已修改昵称')
  } catch (error) {
    toast(error instanceof Error ? error.message : '修改失败')
  }
}

async function toggleRole(memberKey: string, role: ScoreMember['role']) {
  try {
    await store.updateMemberRole(memberKey, role === 'scorer' ? 'viewer' : 'scorer')
  } catch (error) {
    toast(error instanceof Error ? error.message : '授权失败')
  }
}

async function toggleSeatPermission(member: ScoreMember) {
  try {
    await store.updateMemberSeatPermission(member.memberKey, !member.canChangeSeat)
    toast(member.canChangeSeat ? '已取消换座' : '已允许换座')
  } catch (error) {
    toast(error instanceof Error ? error.message : '换座授权失败')
  }
}

function openMemberManage(member: ScoreMember) {
  const items: Array<{ label: string; action: () => void }> = []
  if (member.role !== 'owner') {
    items.push({
      label: member.role === 'scorer' ? '取消记分授权' : '授权记分',
      action: () => void toggleRole(member.memberKey, member.role),
    })
    items.push({
      label: member.canChangeSeat ? '取消换座授权' : '授权换座',
      action: () => void toggleSeatPermission(member),
    })
  }
  if (boundPlayerFor(member.memberKey)) {
    items.push({
      label: '移出占位',
      action: () => void unbindMemberSeat(member),
    })
  }
  if (member.role !== 'owner') {
    items.push({
      label: '删除成员',
      action: () => confirmRemoveMember(member),
    })
  }
  if (!items.length) return
  uni.showActionSheet({
    itemList: items.map((item) => item.label),
    success: (res) => {
      items[res.tapIndex]?.action()
    },
  })
}

async function bindMemberSeat(member: ScoreMember, event: Event) {
  if (!room.value) return
  const index = Number((event as { detail?: { value?: string | number } }).detail?.value ?? 0)
  const player = availableSeatOptions(member)[index]
  if (!player) return
  try {
    await store.bindMemberToPlayer(member.memberKey, player.id)
    toast('已设置占位')
  } catch (error) {
    toast(error instanceof Error ? error.message : '占位失败')
  }
}

async function unbindMemberSeat(member: ScoreMember) {
  try {
    await store.unbindMemberFromPlayer(member.memberKey)
    toast('已移出占位')
  } catch (error) {
    toast(error instanceof Error ? error.message : '移出失败')
  }
}

function confirmRemoveMember(member: ScoreMember) {
  uni.showModal({
    title: '删除成员',
    content: `删除 ${member.name} 后，对方需要重新输入房间号加入`,
    confirmText: '删除',
    confirmColor: '#dc2626',
    success: (res) => {
      if (!res.confirm) return
      void removeMember(member)
    },
  })
}

async function removeMember(member: ScoreMember) {
  try {
    await store.removeMember(member.memberKey)
    toast('已删除成员')
  } catch (error) {
    toast(error instanceof Error ? error.message : '删除失败')
  }
}

function promptAddPlayer() {
  if (!store.isOwner) return
  ;(uni.showModal as any)({
    title: '添加玩家',
    editable: true,
    placeholderText: '请输入玩家昵称',
    confirmText: '添加',
    success: (res: { confirm: boolean; content?: string }) => {
      if (!res.confirm) return
      newPlayerName.value = res.content || ''
      void addPlayer()
    },
  })
}

async function addPlayer() {
  try {
    await store.addPlayer(newPlayerName.value)
    newPlayerName.value = ''
  } catch (error) {
    toast(error instanceof Error ? error.message : '添加失败')
  }
}

function canUndo(record: ScoreRecord) {
  if (!store.currentMember) return false
  return canUndoScoreRecord(store.currentRole, store.currentMember.memberKey, record)
}

async function undoRecord(record: ScoreRecord) {
  try {
    await store.undoRecord(record)
  } catch (error) {
    toast(error instanceof Error ? error.message : '撤销失败')
  }
}

function recordTitle(record: ScoreRecord) {
  if (record.type === 'undo') return record.note || '撤销记分'
  const names = new Map(room.value?.players.map((player) => [player.id, player.name]) ?? [])
  const winnerName = record.winnerPlayerName || names.get(record.winnerPlayerId || '') || ''
  const scoreLabel = record.changes
    .map((item) => `${names.get(item.playerId) || '玩家'} ${item.delta > 0 ? '+' : ''}${item.delta}`)
    .join('，')
  return winnerName ? `${winnerName} 胜 · ${scoreLabel}` : scoreLabel
}

function formatTime(timestamp: number) {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hours = `${date.getHours()}`.padStart(2, '0')
  const minutes = `${date.getMinutes()}`.padStart(2, '0')
  return `${year}/${month}/${day} ${hours}:${minutes}`
}
</script>

<style lang="scss" scoped>
$green: #1b5e3b;
$green-soft: #eaf5e6;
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

.role-pill {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: #eaf5e6;
}

.role-pill--hero {
  padding: 2rpx 24rpx;
  border-radius: 0 24rpx 0 12rpx;
  background: #6dbb8a;
}

.role-pill-text {
  font-size: 21rpx;
  line-height: 1.2;
  font-weight: 700;
  color: $green;
}

.role-pill--hero .role-pill-text {
  color: #fff;
}

.room-hero {
  position: relative;
  box-sizing: border-box;
  min-height: 196rpx;
  padding: 24rpx;
  border-radius: 24rpx;
  background: $green;
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.role-pill--hero {
  position: absolute;
  top: 0;
  right: 0;
}

.room-number-block {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.room-number-line {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.room-number {
  font-size: 56rpx;
  line-height: 1.1;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1rpx;
}

.copy-wrap {
  width: 44rpx;
  height: 44rpx;
  flex-shrink: 0;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
}

.copy-icon {
  width: 26rpx;
  height: 26rpx;
}

.room-sub {
  margin-top: 10rpx;
  font-size: 23rpx;
  font-weight: 500;
  color: #fff;
}

.hero-tile {
  width: 118rpx;
  height: 134rpx;
  flex-shrink: 0;
  transform: rotate(16deg);
}

.room-mode {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.mode-line {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.mode-text {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.9);
}

.chevron-right {
  width: 10rpx;
  height: 10rpx;
  border-top: 2rpx solid rgba(255, 255, 255, 0.7);
  border-right: 2rpx solid rgba(255, 255, 255, 0.7);
  transform: rotate(45deg);
}

.segment-switch {
  margin-top: 22rpx;
  padding: 6rpx;
  border-radius: 999rpx;
  background: #f0f1ec;
  display: flex;
}

.segment {
  flex: 1;
  height: 76rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.segment--active {
  background: $green;
  box-shadow: 0 4rpx 12rpx rgba(27, 94, 59, 0.16);
}

.segment-text {
  font-size: 28rpx;
  font-weight: 700;
  color: $muted;
}

.segment--active .segment-text {
  color: #fff;
}

.panel {
  margin-top: 22rpx;
  padding: 24rpx;
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 6rpx 18rpx rgba(31, 41, 55, 0.04);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.panel-title {
  font-size: 30rpx;
  line-height: 1.3;
  font-weight: 700;
  color: $ink;
}

.panel-tip {
  font-size: 21rpx;
  color: $muted;
}

.rank-row {
  height: 88rpx;
  border-bottom: 1rpx solid #f0f2ed;
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.panel .rank-row:first-of-type {
  margin-top: 12rpx;
}

.rank-row:last-child {
  border-bottom: none;
}

.rank-badge {
  width: 40rpx;
  height: 40rpx;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  font-weight: 700;
  color: #fff;
}

.rank-badge--gold {
  background: #f5ad33;
}

.rank-badge--silver {
  background: #b9bec2;
}

.rank-badge--bronze {
  background: #cd8b5a;
}

.rank-badge--plain {
  background: #b9bec2;
}

.avatar {
  width: 56rpx;
  height: 56rpx;
  flex-shrink: 0;
  border-radius: 50%;
}

.rank-main {
  flex: 1;
  min-width: 0;
}

.rank-name-line {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.rank-name {
  font-size: 27rpx;
  font-weight: 700;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.owner-tag {
  flex-shrink: 0;
  padding: 4rpx 10rpx;
  border-radius: 999rpx;
  background: $green-soft;
  font-size: 18rpx;
  line-height: 1.2;
  color: $green;
}

.rank-score {
  flex-shrink: 0;
  min-width: 80rpx;
  text-align: right;
  font-size: 28rpx;
  font-weight: 700;
  color: $green;
}

.rank-score--minus {
  color: $orange;
}

.more-icon {
  width: 26rpx;
  height: 26rpx;
  flex-shrink: 0;
  margin-left: 4rpx;
}

.change-row {
  height: 88rpx;
  border-bottom: 1rpx solid #f0f2ed;
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.change-row:first-of-type {
  margin-top: 16rpx;
}

.change-row:last-child {
  border-bottom: none;
}

.player-pill {
  width: 76rpx;
  height: 56rpx;
  flex-shrink: 0;
  border-radius: 14rpx;
  background: #f5f6f2;
  text-align: center;
  line-height: 56rpx;
  font-size: 25rpx;
  font-weight: 700;
  color: $ink;
}

.step-btn {
  width: 108rpx;
  height: 60rpx;
  flex-shrink: 0;
  border-radius: 16rpx;
  background: #eaf5e6;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-btn text {
  font-size: 36rpx;
  line-height: 1;
  font-weight: 500;
  color: $green;
}

.step-btn--active {
  background: $green;
}

.step-btn--active text {
  color: #fff;
}

.change-input {
  width: 80rpx;
  flex: 1;
  min-width: 60rpx;
  text-align: center;
  font-size: 26rpx;
  font-weight: 700;
  color: $ink;
}

.field-placeholder {
  color: #a0aaa3;
  font-size: 24rpx;
}

.tip-row {
  margin-top: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
}

.tip-icon {
  width: 26rpx;
  height: 26rpx;
}

.tip-text {
  font-size: 21rpx;
  color: $muted;
}

.note-input {
  height: 72rpx;
  margin-top: 14rpx;
  padding: 0 4rpx;
  font-size: 24rpx;
  color: $ink;
}

.primary-btn {
  position: relative;
  width: 100%;
  height: 92rpx;
  margin: 12rpx 0 0;
  padding: 0;
  border-radius: 999rpx;
  background: $green;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.primary-btn::after {
  border: none;
}

.primary-check {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-100%, -50%);
  margin-left: -70rpx;
  font-size: 30rpx;
  color: #fff;
}

.primary-btn-text {
  font-size: 28rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}

.fast-rule-row {
  margin-top: 20rpx;
  display: flex;
  align-items: flex-end;
  gap: 14rpx;
}

.fast-field {
  flex: 1;
  min-width: 0;
}

.fast-label {
  font-size: 21rpx;
  color: $muted;
}

.fast-input {
  height: 72rpx;
  margin-top: 8rpx;
  padding: 0 18rpx;
  border-radius: 14rpx;
  background: #f7f8f4;
  font-size: 26rpx;
  color: $ink;
}

.small-dark-btn {
  margin: 0;
  padding: 0 22rpx;
  height: 72rpx;
  border-radius: 14rpx;
  background: $green;
  color: #fff;
  font-size: 24rpx;
  line-height: 72rpx;
}

.small-dark-btn::after {
  border: none;
}

.winner-list {
  margin-top: 20rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.winner-chip {
  padding: 12rpx 22rpx;
  border-radius: 999rpx;
  background: #f7f8f4;
  border: 1rpx solid $line;
}

.winner-chip--active {
  background: $green-soft;
  border-color: #bcd9b5;
}

.winner-chip-text {
  font-size: 22rpx;
  color: $ink;
}

.winner-chip--active .winner-chip-text {
  font-weight: 700;
  color: $green;
}

.fast-summary {
  display: block;
  margin-top: 16rpx;
  font-size: 21rpx;
  line-height: 1.5;
  color: $muted;
}

.member-grid {
  margin-top: 20rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.member-item {
  width: 108rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.member-avatar-wrap {
  position: relative;
}

.member-avatar {
  width: 76rpx;
  height: 76rpx;
  border-radius: 50%;
}

.member-avatar--empty {
  width: 76rpx;
  height: 76rpx;
  border-radius: 50%;
  border: 2rpx dashed #cfd8d0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  color: #aab5ac;
}

.member-owner-tag {
  position: absolute;
  left: 50%;
  bottom: -6rpx;
  transform: translateX(-50%);
  padding: 2rpx 10rpx;
  border-radius: 999rpx;
  background: $green-soft;
  font-size: 17rpx;
  line-height: 1.4;
  color: $green;
  white-space: nowrap;
}

.member-name {
  max-width: 108rpx;
  font-size: 20rpx;
  color: $muted;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-actions {
  margin-top: 22rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.member-action-picker {
  display: block;
}

.ghost-btn {
  margin: 0;
  padding: 0 24rpx;
  height: 62rpx;
  min-width: 120rpx;
  border-radius: 999rpx;
  background: #fff;
  border: 1rpx solid #dde5dc;
  font-size: 22rpx;
  line-height: 60rpx;
  text-align: center;
  color: $ink;
}

.ghost-btn::after {
  border: none;
}

.ghost-btn--green {
  display: block;
  color: $green;
  background: $green-soft;
  border-color: #cfe4cb;
}

.record-empty {
  padding: 32rpx 0;
  text-align: center;
}

.record-empty-text {
  font-size: 22rpx;
  color: $muted;
}

.record-row {
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f2ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.panel .record-row:first-of-type {
  margin-top: 10rpx;
}

.record-row:last-child {
  border-bottom: none;
}

.record-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.record-title {
  font-size: 24rpx;
  line-height: 1.4;
  color: $ink;
}

.record-time {
  font-size: 20rpx;
  color: $muted;
}

.undo-btn {
  flex-shrink: 0;
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: #fff1ee;
  font-size: 21rpx;
  color: #e0614b;
}

.error-block {
  margin-top: 20rpx;
}

.error-text {
  font-size: 22rpx;
  color: #e0614b;
}

.scroll-tail {
  height: 48rpx;
}
</style>
