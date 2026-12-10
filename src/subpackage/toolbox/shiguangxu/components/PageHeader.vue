<template>
  <view class="sgx-header" :class="`sgx-header--${props.tone}`">
    <view
      class="status-placeholder"
      :style="{ height: (props.compact ? layout.statusBarHeight : layout.navBarHeight) + 'px' }"
    />
    <view class="header-bar" :style="props.compact ? { height: layout.navContentHeight + 'px' } : undefined">
      <view class="header-back" :style="{ left: padLeft + 'px' }">
        <view class="back-btn" @tap="onBack">
          <text class="back-icon">‹</text>
        </view>
      </view>

      <text class="header-title">{{ props.title }}</text>

      <view class="header-actions" :style="{ right: padRight + 'px' }">
        <slot name="right" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { useNavBarLayout } from '@/composables/useNavBarLayout'

const props = withDefaults(
  defineProps<{
    title: string
    tone?: 'default' | 'soft' | 'paper'
    compact?: boolean
  }>(),
  { tone: 'default', compact: false },
)

const emit = defineEmits<{
  back: []
}>()

const { layout } = useNavBarLayout()
const slots = useSlots()

const hasRightSlot = computed(() => Boolean(slots.right))

const padLeft = computed(() => uni.upx2px(24))
/**
 * 非 compact：标题栏在状态栏+胶囊行之下，与胶囊无水平重叠，用常规右边距即可贴右。
 * compact：标题栏与胶囊同一行，右侧内容必须让到胶囊左边，否则会被原生胶囊覆盖。
 */
const padRight = computed(() =>
  props.compact && hasRightSlot.value ? layout.value.capsuleRightGap + uni.upx2px(8) : uni.upx2px(16),
)

const onBack = () => {
  emit('back')
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.status-placeholder {
  width: 100%;
}

.header-bar {
  position: relative;
  width: 100%;
  height: 88rpx;
  box-sizing: border-box;
}

.header-back {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
}

.header-actions {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.header-title {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 1;
  max-width: 40%;
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
  color: #1a1a2e;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}

.back-btn {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(91, 33, 182, 0.12);
}

.back-icon {
  font-size: 44rpx;
  line-height: 1;
  color: #5b21b6;
  margin-top: -4rpx;
}

/* 计分器设计体系：米白底、白圆返回键、深墨色标题 */
.sgx-header--paper {
  background: #f8f7f2;

  .back-btn {
    width: 60rpx;
    height: 60rpx;
    background: #fff;
    border: 1rpx solid #e8ede4;
    box-shadow: 0 2rpx 8rpx rgba(31, 41, 55, 0.05);
  }

  .back-icon {
    font-size: 40rpx;
    color: #1f2937;
    margin-top: -6rpx;
  }

  .header-title {
    font-size: 32rpx;
    font-weight: 700;
    color: #1f2937;
    letter-spacing: 0;
  }
}

.sgx-header--soft {
  background: linear-gradient(180deg, #ede9fe 0%, #f5f3ff 100%);

  .back-btn {
    width: 56rpx;
    height: 56rpx;
    background: rgba(255, 255, 255, 0.75);
    border: 1rpx solid rgba(139, 92, 246, 0.12);
    box-shadow: none;
  }

  .back-icon {
    font-size: 40rpx;
    color: #7c3aed;
  }

  .header-title {
    font-size: 32rpx;
    font-weight: 700;
    color: #312e81;
    letter-spacing: 1rpx;
  }
}
</style>
