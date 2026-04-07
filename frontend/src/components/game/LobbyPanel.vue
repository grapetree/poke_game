<script setup lang="ts">
const props = defineProps<{
  name: string;
  roomCode: string;
  disabled: boolean;
  pendingCreateRoom: boolean;
  pendingJoinRoom: boolean;
}>();

const emit = defineEmits<{
  (e: "update:name", value: string): void;
  (e: "update:roomCode", value: string): void;
  (e: "create"): void;
  (e: "join"): void;
  (e: "openGuide"): void;
}>();

/** H5: target.value；微信小程序: detail.value */
const pickVal = (e: any) => {
  if (e?.detail?.value != null) return String(e.detail.value);
  if (e?.target?.value != null) return String(e.target.value);
  return "";
};
</script>

<template>
  <view class="lobby-card">
    <view class="lobby-head">
      <text class="lobby-title">快速开始</text>
      <wd-button type="info" size="small" plain hairline custom-class="guide-wd" @click="emit('openGuide')">新手指引</wd-button>
    </view>

    <text class="field-label">昵称</text>
    <view class="inp-shell">
      <input
        class="native-inp"
        type="text"
        :value="props.name"
        placeholder="输入昵称"
        placeholder-class="inp-ph"
        :disabled="props.disabled"
        maxlength="16"
        @input="emit('update:name', pickVal($event))"
      />
    </view>

    <wd-button
      type="primary"
      block
      size="medium"
      :disabled="props.disabled"
      :loading="props.pendingCreateRoom"
      custom-class="lobby-btn-main"
      @click="emit('create')"
    >
      {{ props.pendingCreateRoom ? "创建中..." : "创建房间" }}
    </wd-button>

    <view class="join-section">
      <text class="field-label">加入已有房间</text>
      <text class="field-hint">在下面输入 6 位房号（不区分大小写）</text>
      <view class="inp-shell">
        <input
          class="native-inp native-inp--room"
          type="text"
          :value="props.roomCode"
          placeholder="例如 AGSATE"
          placeholder-class="inp-ph"
          :disabled="props.disabled"
          maxlength="12"
          @input="emit('update:roomCode', pickVal($event).toUpperCase())"
        />
      </view>
      <wd-button
        type="primary"
        block
        plain
        size="medium"
        :disabled="props.disabled"
        :loading="props.pendingJoinRoom"
        custom-class="lobby-btn-join"
        @click="emit('join')"
      >
        {{ props.pendingJoinRoom ? "加入中..." : "加入房间" }}
      </wd-button>
    </view>
  </view>
</template>

<style scoped>
.lobby-card {
  position: relative;
  z-index: 5;
  flex: 1;
  min-height: 0;
  margin-top: 0;
  max-width: 420px;
  width: 100%;
  align-self: center;
  background: rgba(8, 18, 35, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  padding: 14px 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
}
.lobby-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}
.lobby-title {
  font-size: 15px;
  font-weight: 700;
  color: #e2e8f0;
  letter-spacing: 0.02em;
}
.field-label {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 4px;
}
.field-hint {
  font-size: 10px;
  color: #64748b;
  margin-top: -4px;
  margin-bottom: 2px;
}
.join-section {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px solid rgba(148, 163, 184, 0.18);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
:deep(.guide-wd) {
  flex-shrink: 0;
}
.inp-shell {
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  background: rgba(30, 41, 59, 0.95);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 10px;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.2);
}
.native-inp {
  flex: 1;
  width: 100%;
  min-height: 44px;
  line-height: 44px;
  border: none;
  outline: none;
  background: transparent;
  color: #f8fafc;
  font-size: 15px;
}
.native-inp--room {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
:deep(.lobby-btn-main) {
  margin-top: 2px;
  border-radius: 10px !important;
  height: 40px !important;
  font-size: 14px !important;
}
:deep(.lobby-btn-join) {
  margin-top: 2px;
  border-radius: 10px !important;
  height: 40px !important;
  font-size: 14px !important;
  border-width: 2px !important;
  font-weight: 600 !important;
}
</style>

<style>
/* placeholder-class 需非 scoped，小程序与 H5 均生效 */
.inp-ph {
  color: #64748b !important;
}
</style>
