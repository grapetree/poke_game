<script setup lang="ts">
const props = defineProps<{
  text: string;
}>();

const emit = defineEmits<{
  (e: "close"): void;
}>();
</script>

<template>
  <!-- #ifdef H5 -->
  <Teleport to="body">
    <view class="modal-root">
      <view class="modal-mask" @click="emit('close')" />
      <view class="modal-center" @click.stop>
        <view class="report-card">
          <view class="report-close" aria-label="关闭" @click="emit('close')">×</view>
          <view class="report-title">本局战报</view>
          <view class="report-body">{{ props.text }}</view>
          <button type="button" class="report-ok" @click="emit('close')">继续下一局</button>
        </view>
      </view>
    </view>
  </Teleport>
  <!-- #endif -->
  <!-- #ifndef H5 -->
  <view class="modal-root">
    <view class="modal-mask" @click="emit('close')" />
    <view class="modal-center" @click.stop>
      <view class="report-card">
        <view class="report-close" @click="emit('close')">×</view>
        <view class="report-title">本局战报</view>
        <view class="report-body">{{ props.text }}</view>
        <button type="button" class="report-ok" @click="emit('close')">继续下一局</button>
      </view>
    </view>
  </view>
  <!-- #endif -->
</template>

<style scoped>
.modal-root {
  position: fixed;
  inset: 0;
  z-index: 25000;
  pointer-events: auto;
}
.modal-mask {
  position: absolute;
  inset: 0;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(8px);
}
.modal-center {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  pointer-events: none;
}
.report-card {
  pointer-events: auto;
  position: relative;
  width: min(90vw, 420px);
  padding: 20px 18px 18px;
  background: linear-gradient(165deg, rgba(30, 41, 59, 0.98), rgba(15, 23, 42, 0.99));
  border: 1px solid rgba(148, 163, 184, 0.38);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
}
.report-close {
  position: absolute;
  top: 10px;
  right: 12px;
  width: 32px;
  height: 32px;
  line-height: 30px;
  text-align: center;
  font-size: 22px;
  color: #94a3b8;
  border-radius: 8px;
}
.report-close:active {
  background: rgba(255, 255, 255, 0.08);
}
.report-title {
  font-size: 16px;
  font-weight: 700;
  color: #dbeafe;
  margin-bottom: 12px;
  padding-right: 28px;
}
.report-body {
  color: #cbd5e1;
  font-size: 13px;
  line-height: 1.55;
  margin-bottom: 16px;
  max-height: 42vh;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
  -webkit-overflow-scrolling: touch;
}
.report-ok {
  width: 100%;
  height: 42px;
  border: none;
  border-radius: 11px;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  background: linear-gradient(135deg, #0ea5e9, #2563eb);
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.35);
}
.report-ok:active {
  opacity: 0.92;
}
</style>
