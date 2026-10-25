<template>
  <view class="page">
    <PageHeader :title="titleText" tone="soft" compact />
    <scroll-view class="scroll" scroll-y>
      <view class="form-card">
        <view class="form-intro">
          <text class="form-kicker">QUESTION EDITOR</text>
          <text class="form-heading">把题目整理清楚</text>
          <text class="form-caption">填写题干、答案和解析，图片可按需添加。</text>
        </view>

        <view class="field-group">
          <view class="field-heading">
            <text class="field-label">题目内容</text>
            <text class="required-mark">必填</text>
          </view>
          <input v-model="form.title" class="input title-input" placeholder="输入题目标题" placeholder-class="ph" />
        </view>

        <view class="field-group">
          <view class="field-heading">
            <text class="field-label">题目类型</text>
            <text class="field-hint">选择合适的作答方式</text>
          </view>
          <view class="switch-row">
            <view class="switch-chip" :class="{ active: form.type === 'choice' }" @tap="form.type = 'choice'">
              <text class="type-mark">A</text><text>选择题</text>
            </view>
            <view class="switch-chip" :class="{ active: form.type === 'qa' }" @tap="form.type = 'qa'">
              <text class="type-mark">答</text><text>问答题</text>
            </view>
          </view>
        </view>

        <view v-if="form.type === 'choice'" class="field-group answer-group">
          <view class="field-heading">
            <text class="field-label">选项与答案</text>
            <text class="field-hint">答案序号从 0 开始</text>
          </view>
          <view class="options">
            <view v-for="(option, index) in form.options" :key="index" class="option-row">
              <text class="option-label">{{ String.fromCharCode(65 + index) }}</text>
              <input v-model="form.options[index]" class="input option-input" :placeholder="`填写选项 ${index + 1}`" placeholder-class="ph" />
            </view>
          </view>
          <view class="correct-answer-row">
            <text class="correct-answer-label">正确答案序号</text>
            <input v-model="answerIndexText" class="input answer-index-input" type="number" placeholder="0" />
          </view>
        </view>

        <view v-else class="field-group answer-group">
          <view class="field-heading">
            <text class="field-label">标准答案</text>
            <text class="field-hint">写下参考回答</text>
          </view>
          <textarea v-model="form.answerText" class="answer answer-main" placeholder="输入标准答案…" placeholder-class="ph" />
        </view>

        <view class="field-group">
          <view class="field-heading">
            <text class="field-label">解析</text>
            <text class="field-hint">选填，帮助理解考点</text>
          </view>
          <textarea v-model="form.analysis" class="answer analysis-input" placeholder="补充解题思路或知识点…" placeholder-class="ph" />
        </view>

        <view class="field-group image-section">
          <view class="field-heading">
            <text class="field-label">题目图片</text>
            <text class="field-hint">可添加多张，点击可预览</text>
          </view>
          <view class="image-add-row">
            <input v-model="newImageUrl" class="input image-input" placeholder="粘贴图片链接" placeholder-class="ph" />
            <view class="image-add-btn" @tap="addImage"><text class="add-symbol">＋</text>添加</view>
          </view>
          <view v-if="form.imageUrls.length" class="image-grid">
            <view v-for="(url, index) in form.imageUrls" :key="`${url}-${index}`" class="image-item">
              <image class="image-preview" :src="url" mode="aspectFill" @tap="previewImage(url)" />
              <view class="image-remove" @tap="removeImage(index)">×</view>
            </view>
          </view>
          <view v-else class="image-empty"><text class="image-empty-mark">▧</text><text>添加图片后会显示在这里</text></view>
        </view>

        <view class="actions">
          <text class="save-hint">内容会保存到当前题库</text>
          <view class="save-btn" @tap="save"><text>保存题目</text><text class="save-arrow">→</text></view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import PageHeader from '../../shiguangxu/components/PageHeader.vue'
import { useInterviewStore } from '@/store/interview'
import type { InterviewQuestionType } from '@/store/interviewSeed'

const store = useInterviewStore()
const bankId = ref('')
const questionId = ref('')
const answerIndexText = ref('0')
const newImageUrl = ref('')
const form = reactive({
  id: '',
  bankId: '',
  title: '',
  type: 'choice' as InterviewQuestionType,
  options: ['', '', '', ''],
  answerText: '',
  analysis: '',
  imageUrls: [] as string[],
})

const titleText = computed(() => (questionId.value ? '编辑题目' : '新增题目'))

onLoad(async (query = {}) => {
  bankId.value = typeof query.bankId === 'string' ? query.bankId : ''
  questionId.value = typeof query.questionId === 'string' ? query.questionId : ''
  await store.init()
  if (bankId.value) form.bankId = bankId.value
  if (questionId.value) {
    const current = store.questionMap[questionId.value]
    if (current) {
      form.id = current.id
      form.bankId = current.bankId
      form.title = current.title
      form.type = current.type
      form.options = [...current.options, '', '', '', ''].slice(0, 4)
      form.answerText = current.answerText
      form.analysis = current.analysis
      form.imageUrls = current.imageUrls?.length ? [...current.imageUrls] : current.imageUrl ? [current.imageUrl] : []
      answerIndexText.value = typeof current.answerIndex === 'number' ? String(current.answerIndex) : '0'
    }
  }
})

function addImage() {
  const url = newImageUrl.value.trim()
  if (!url) return
  form.imageUrls.push(url)
  newImageUrl.value = ''
}

function removeImage(index: number) {
  form.imageUrls.splice(index, 1)
}

function previewImage(url: string) {
  uni.previewImage({ current: url, urls: form.imageUrls })
}

async function save() {
  const imageUrls = form.imageUrls.map((item) => item.trim()).filter(Boolean)
  const payload = {
    id: form.id || `question_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    bankId: form.bankId.trim(),
    title: form.title.trim(),
    type: form.type,
    options: form.options,
    answerText: form.type === 'qa' ? form.answerText.trim() : form.options[Number(answerIndexText.value) || 0] || '',
    answerIndex: form.type === 'choice' ? Number(answerIndexText.value) || 0 : undefined,
    analysis: form.analysis.trim(),
    tags: [],
    imageUrl: imageUrls[0] || undefined,
    imageUrls,
  }
  if (!payload.bankId || !payload.title) {
    uni.showToast({ title: '题库和标题不能为空', icon: 'none' })
    return
  }
  if (form.type === 'choice' && payload.options.some((item) => !item.trim())) {
    uni.showToast({ title: '选择题需要补全选项', icon: 'none' })
    return
  }
  if (questionId.value) {
    await store.updateQuestion(payload)
  } else {
    await store.addQuestion(payload)
  }
  uni.navigateBack()
}
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  background: #f5f6f8;
}

.scroll {
  height: calc(100vh - 88rpx);
  padding: 0 24rpx 44rpx;
  box-sizing: border-box;
}

.form-card {
  margin: 16rpx 0 34rpx;
  padding: 30rpx 26rpx 24rpx;
  border: 1rpx solid #e9edf2;
  border-radius: 30rpx;
  background: #fff;
  box-shadow: 0 12rpx 36rpx rgba(28, 43, 61, .06);
}

.form-intro {
  padding: 4rpx 4rpx 26rpx;
  border-bottom: 1rpx solid #edf0f4;
}

.form-kicker {
  display: block;
  color: #8390a0;
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
}

.form-heading {
  display: block;
  margin-top: 9rpx;
  color: #172b46;
  font-size: 34rpx;
  line-height: 1.3;
  font-weight: 800;
}

.form-caption {
  display: block;
  margin-top: 8rpx;
  color: #8b96a5;
  font-size: 22rpx;
}

.field-group { margin-top: 27rpx; }
.field-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14rpx;
  margin-bottom: 13rpx;
}
.field-label { color: #26384e; font-size: 25rpx; font-weight: 800; }
.field-hint { color: #97a1ae; font-size: 20rpx; }
.required-mark { color: #d97756; font-size: 20rpx; }

.input, .answer {
  width: 100%;
  box-sizing: border-box;
  border: 1rpx solid #e8edf2;
  border-radius: 17rpx;
  background: #f8fafb;
  color: #23364b;
  font-size: 25rpx;
}
.input { min-height: 82rpx; padding: 0 20rpx; }
.title-input { min-height: 92rpx; background: #f7f9fb; font-size: 27rpx; font-weight: 600; }
.ph { color: #a5aeba; }

.switch-row {
  display: flex;
  gap: 12rpx;
  padding: 7rpx;
  border-radius: 19rpx;
  background: #f2f5f8;
}
.switch-chip {
  flex: 1;
  min-height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  border: 1rpx solid transparent;
  border-radius: 14rpx;
  color: #6f7d8d;
  font-size: 24rpx;
  font-weight: 700;
}
.switch-chip.active {
  border-color: #e7edf4;
  background: #fff;
  color: #183250;
  box-shadow: 0 4rpx 12rpx rgba(26, 48, 74, .07);
}
.type-mark {
  width: 34rpx;
  height: 34rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10rpx;
  background: #e9eef4;
  color: #65758a;
  font-size: 18rpx;
  font-weight: 800;
}
.switch-chip.active .type-mark { background: #e5edf7; color: #244b73; }

.options { display: flex; flex-direction: column; gap: 11rpx; }
.option-row { display: flex; align-items: center; gap: 12rpx; }
.option-label {
  width: 42rpx;
  height: 42rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 13rpx;
  background: #edf2f7;
  color: #556b83;
  font-size: 20rpx;
  font-weight: 800;
}
.option-input { flex: 1; min-width: 0; }
.correct-answer-row {
  margin-top: 13rpx;
  padding: 13rpx 15rpx 13rpx 19rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  border-radius: 16rpx;
  background: #f4f7fa;
}
.correct-answer-label { color: #526277; font-size: 22rpx; font-weight: 600; }
.answer-index-input { width: 108rpx; min-height: 62rpx; padding: 0 14rpx; text-align: center; background: #fff; }

.answer { min-height: 190rpx; padding: 18rpx 20rpx; line-height: 1.55; }
.answer-main { min-height: 230rpx; }
.analysis-input { min-height: 180rpx; }
.image-section { padding-bottom: 2rpx; }
.image-add-row { display: flex; align-items: center; gap: 12rpx; }
.image-input { flex: 1; min-width: 0; }
.image-add-btn {
  min-height: 78rpx;
  padding: 0 19rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5rpx;
  flex-shrink: 0;
  border-radius: 16rpx;
  background: #eaf0f6;
  color: #284563;
  font-size: 22rpx;
  font-weight: 700;
}
.add-symbol { font-size: 29rpx; line-height: 1; }
.image-empty {
  min-height: 90rpx;
  margin-top: 13rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9rpx;
  border: 1rpx dashed #dbe2e9;
  border-radius: 16rpx;
  color: #a0aab6;
  font-size: 20rpx;
}
.image-empty-mark { color: #9aa9b8; font-size: 28rpx; }
.image-grid { display: flex; flex-wrap: wrap; gap: 14rpx; margin-top: 14rpx; }
.image-item { position: relative; width: 150rpx; height: 150rpx; }
.image-preview { width: 100%; height: 100%; border-radius: 15rpx; background: #eef2f5; }
.image-remove {
  position: absolute;
  top: -9rpx;
  right: -9rpx;
  width: 38rpx;
  height: 38rpx;
  border: 3rpx solid #fff;
  border-radius: 50%;
  background: #263c54;
  color: #fff;
  text-align: center;
  line-height: 34rpx;
  font-size: 26rpx;
}

.actions {
  margin-top: 30rpx;
  padding-top: 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  border-top: 1rpx solid #edf0f4;
}
.save-hint { color: #9aa4b0; font-size: 19rpx; }
.save-btn {
  min-width: 174rpx;
  height: 76rpx;
  padding: 0 21rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  border-radius: 18rpx;
  background: #183653;
  color: #fff;
  font-size: 24rpx;
  font-weight: 800;
  box-shadow: 0 8rpx 18rpx rgba(24, 54, 83, .16);
}
.save-arrow { color: #bdd0df; font-size: 27rpx; }
</style>
