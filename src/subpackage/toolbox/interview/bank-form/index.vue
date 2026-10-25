<template>
  <view class="page">
    <PageHeader title="新建题库" tone="soft" compact />
    <scroll-view class="scroll" scroll-y>
      <view class="form-card">
        <input v-model="form.name" class="input" placeholder="题库名称" placeholder-class="ph" />
        <textarea v-model="form.description" class="answer" placeholder="题库说明（可选）" />

        <view class="color-title">选择颜色</view>
        <view class="colors">
          <view
            v-for="color in colors"
            :key="color"
            class="color-chip"
            :class="{ active: form.color === color }"
            :style="{ background: color }"
            @tap="form.color = color"
          />
        </view>

        <view class="actions">
          <view class="btn ghost" @tap="save">创建题库</view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore } from '@/store/interview'

const store = useInterviewStore()
const colors = ['#2563EB', '#7C3AED', '#DB2777', '#EA580C', '#059669', '#0F766E']
const form = reactive({
  name: '',
  description: '',
  color: colors[0],
})

async function save() {
  const name = form.name.trim()
  if (!name) {
    uni.showToast({ title: '题库名称不能为空', icon: 'none' })
    return
  }

  try {
    const bank = await store.createBank({
      id: `bank_${Date.now()}`,
      name,
      description: form.description.trim(),
      color: form.color,
    })
    uni.showToast({ title: '创建成功', icon: 'success' })
    setTimeout(() => {
      uni.redirectTo({ url: `/subpackage/toolbox/interview/bank/index?bankId=${bank.id}` })
    }, 250)
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : '创建失败', icon: 'none' })
  }
}
</script>

<style scoped lang="scss">
.page { min-height: 100vh; background: #f7f4ec; }
.scroll { height: calc(100vh - 88rpx); padding: 0 24rpx 32rpx; box-sizing: border-box; }
.form-card { margin-top: 12rpx; padding: 22rpx; border-radius: 24rpx; background: #fff; box-shadow: 0 10rpx 30rpx rgba(16,35,63,.08); display: grid; gap: 14rpx; }
.input, .answer { width: 100%; min-height: 84rpx; padding: 16rpx; border-radius: 18rpx; background: #f8fafc; box-sizing: border-box; }
.answer { min-height: 180rpx; }
.color-title { color: #334155; font-size: 26rpx; font-weight: 700; margin-top: 8rpx; }
.colors { display: flex; flex-wrap: wrap; gap: 18rpx; }
.color-chip { width: 58rpx; height: 58rpx; border-radius: 50%; border: 5rpx solid #fff; box-shadow: 0 0 0 2rpx rgba(100,116,139,.18); box-sizing: border-box; }
.color-chip.active { box-shadow: 0 0 0 4rpx #172554; }
.actions { display: flex; justify-content: flex-end; margin-top: 10rpx; }
.btn { min-width: 180rpx; padding: 20rpx 30rpx; border-radius: 18rpx; text-align: center; }
.ghost { background: #172554; color: #fff; }
.ph { color: #94a3b8; }
</style>
