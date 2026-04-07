<script setup lang="ts">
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
        <view class="guide-card">
          <view class="guide-close" aria-label="关闭" @click="emit('close')">×</view>
          <view class="guide-title">三步上手</view>
          <view class="guide-line">1. 先创建房间或输入房号加入，凑齐 4 人开局。</view>
          <view class="guide-line">2. 叫主：全员可叫花色主（大王+该花色级牌对子）；无人叫花色时，仅庄家可在顶部操作区点「无主开局」（无主仍打级牌与王）。</view>
          <view class="guide-line">3. 出牌须跟首家花色；绝门才可垫牌或上主。</view>
          <view class="guide-tip">提示：右上角会实时显示行动流和赢墩结果。</view>
          <button type="button" class="guide-ok" @click="emit('close')">我知道了</button>
        </view>
      </view>
    </view>
  </Teleport>
  <!-- #endif -->
  <!-- #ifndef H5 -->
  <view class="modal-root">
    <view class="modal-mask" @click="emit('close')" />
    <view class="modal-center" @click.stop>
      <view class="guide-card">
        <view class="guide-close" @click="emit('close')">×</view>
        <view class="guide-title">三步上手</view>
        <view class="guide-line">1. 先创建房间或输入房号加入，凑齐 4 人开局。</view>
        <view class="guide-line">2. 叫主：全员可叫花色主（大王+该花色级牌对子）；无人叫花色时，仅庄家可在顶部操作区点「无主开局」（无主仍打级牌与王）。</view>
        <view class="guide-line">3. 出牌须跟首家花色；绝门才可垫牌或上主。</view>
        <view class="guide-tip">提示：右上角会实时显示行动流和赢墩结果。</view>
        <button type="button" class="guide-ok" @click="emit('close')">我知道了</button>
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
.guide-card {
  pointer-events: auto;
  position: relative;
  width: min(90vw, 400px);
  padding: 20px 18px 18px;
  background: linear-gradient(165deg, rgba(30, 41, 59, 0.98), rgba(15, 23, 42, 0.99));
  border: 1px solid rgba(148, 163, 184, 0.38);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
}
.guide-close {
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
.guide-close:active {
  background: rgba(255, 255, 255, 0.08);
}
.guide-title {
  font-size: 16px;
  font-weight: 700;
  color: #dbeafe;
  margin-bottom: 12px;
  padding-right: 28px;
}
.guide-line {
  color: #cbd5e1;
  font-size: 13px;
  line-height: 1.55;
  margin-bottom: 8px;
}
.guide-tip {
  margin: 12px 0 16px;
  color: #93c5fd;
  font-size: 12px;
  line-height: 1.45;
}
.guide-ok {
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
.guide-ok:active {
  opacity: 0.92;
}
</style>
