<script setup lang="ts">
import RoomActions from "./RoomActions.vue";

defineProps<{
  status: string;
  room: any;
  trumpText: string;
  currentTurnName: string;
  hostName: string;
  canStart: boolean;
  connected: boolean;
  audioEnabled: boolean;
  trumpOptions: string[];
  eligibleTrumpSuits: string[];
  trumpBiddingOpen: boolean;
  dealerDisplayName: string;
  canConfirmNoTrump: boolean;
  isMyTrumpBidTurn: boolean;
  isEligibleTrumpCaller: boolean;
  hasDeclinedTrumpBid: boolean;
  canTrumpBidPassOrSkip: boolean;
  pendingStart: boolean;
  pendingCallTrump: boolean;
  pendingLeaveRoom: boolean;
  pendingCopyRoom: boolean;
}>();

const emit = defineEmits<{
  (e: "toggleAudio"): void;
  (e: "start"): void;
  (e: "callTrump", suit: string): void;
  (e: "confirmNoTrump"): void;
  (e: "trumpBidPass"): void;
  (e: "copyRoom"): void;
  (e: "leaveRoom"): void;
}>();
</script>

<template>
  <view class="top-wrap" :class="{ 'top-wrap--compact': room?.started && trumpBiddingOpen }">
    <view class="title-row">
      <image class="logo" src="/static/game-logo.png" mode="aspectFit" />
      <view class="title-block">
        <view class="title">升级扑克</view>
        <view class="status">状态：{{ status }}</view>
      </view>
      <wd-tag :type="connected ? 'success' : 'danger'" mark custom-class="conn-tag">
        {{ connected ? "在线" : "离线" }}
      </wd-tag>
      <wd-button
        size="small"
        type="info"
        plain
        hairline
        custom-class="audio-wd"
        :disabled="pendingLeaveRoom"
        @click="emit('toggleAudio')"
      >
        {{ audioEnabled ? "音效开" : "音效关" }}
      </wd-button>
    </view>

    <!-- 叫主阶段：单行摘要，避免多格+长文案撑高顶栏 -->
    <view v-if="room && trumpBiddingOpen" class="meta-strip">
      <text class="meta-strip-inner">
        {{ room.id }} {{ room.players.length }}/4 · 主{{ trumpText }} · 级{{ room.trumpRank }} · 庄{{ dealerDisplayName }} · 行动{{ currentTurnName }}
      </text>
    </view>
    <view v-else-if="room" class="room-meta">
      <view class="meta-item">房间：{{ room.id }}（{{ room.players.length }}/4）</view>
      <view class="meta-item">主牌：{{ trumpText }}</view>
      <view class="meta-item">行动：{{ currentTurnName }}</view>
      <view class="meta-item">{{ canStart ? "你是房主" : `房主：${hostName}` }}</view>
    </view>
    <view v-if="room" class="quick-actions" :class="{ 'quick-actions--inline': trumpBiddingOpen && room?.started }">
      <wd-button
        size="small"
        type="primary"
        :disabled="pendingCopyRoom || pendingLeaveRoom"
        :loading="pendingCopyRoom"
        custom-class="qa-btn qa-btn--copy"
        @click="emit('copyRoom')"
      >
        {{ pendingCopyRoom ? "复制中..." : "复制房号" }}
      </wd-button>
      <wd-button
        size="small"
        type="error"
        :disabled="pendingLeaveRoom"
        :loading="pendingLeaveRoom"
        custom-class="qa-btn"
        @click="emit('leaveRoom')"
      >
        {{ pendingLeaveRoom ? "退出中..." : "退出房间" }}
      </wd-button>
    </view>

    <!-- 叫主阶段不展示局长说明（占多行），避免顶栏过高与滚动条 -->
    <view v-if="room?.roundSummary && !(trumpBiddingOpen && room?.started)" class="summary">{{ room.roundSummary }}</view>

    <RoomActions
      v-if="room"
      :room="room"
      :trump-bidding-open="trumpBiddingOpen"
      :can-start="canStart"
      :trump-options="trumpOptions"
      :eligible-trump-suits="eligibleTrumpSuits"
      :can-confirm-no-trump="canConfirmNoTrump"
      :is-my-trump-bid-turn="isMyTrumpBidTurn"
      :is-eligible-trump-caller="isEligibleTrumpCaller"
      :has-declined-trump-bid="hasDeclinedTrumpBid"
      :can-trump-bid-pass-or-skip="canTrumpBidPassOrSkip"
      :pending-start="pendingStart"
      :pending-call-trump="pendingCallTrump"
      @start="emit('start')"
      @call-trump="(s) => emit('callTrump', s)"
      @confirm-no-trump="emit('confirmNoTrump')"
      @trump-bid-pass="emit('trumpBidPass')"
    />
  </view>
</template>

<style scoped>
.top-wrap {
  position: relative;
  overflow: hidden;
  background: linear-gradient(155deg, rgba(24, 38, 64, 0.88) 0%, rgba(10, 18, 38, 0.92) 100%);
  border: 1px solid rgba(212, 175, 55, 0.18);
  border-radius: 16px;
  padding: 12px 12px 11px;
  backdrop-filter: blur(12px);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.05) inset;
}
.top-wrap--compact {
  padding: 8px 10px 7px;
  border-radius: 12px;
}
.top-wrap--compact .room-meta {
  margin-top: 5px;
  gap: 4px;
}
.top-wrap--compact .meta-item {
  padding: 4px 7px;
  font-size: 9px;
  line-height: 1.3;
  border-radius: 8px;
}
.top-wrap--compact .quick-actions {
  margin-top: 5px;
}
.quick-actions--inline {
  margin-top: 4px;
  gap: 6px;
}
.meta-strip {
  margin-top: 5px;
  padding: 4px 8px;
  border-radius: 8px;
  background: rgba(251, 191, 36, 0.07);
  border: 1px solid rgba(251, 191, 36, 0.28);
  overflow: hidden;
}
.meta-strip-inner {
  display: block;
  font-size: 9px;
  line-height: 1.35;
  font-weight: 600;
  color: #fde68a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.top-wrap--compact .title {
  font-size: 15px;
}
.top-wrap--compact .logo {
  width: 26px;
  height: 26px;
}
.meta-item--accent-one {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 0;
}
.meta-item--accent-one .meta-accent-line {
  font-size: 9px;
  line-height: 1.35;
  font-weight: 600;
}
.top-wrap::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.12), transparent);
  pointer-events: none;
}
.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.logo {
  width: 30px;
  height: 30px;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35));
}
.title-block {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.title {
  font-size: 16px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: 0.02em;
  background: linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.status {
  color: #94a3b8;
  font-size: 11px;
  line-height: 1.25;
}
:deep(.conn-tag) {
  margin-left: auto;
}
:deep(.audio-wd) {
  flex-shrink: 0;
}
.room-meta {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.meta-item {
  background: rgba(15, 23, 42, 0.55);
  border-radius: 10px;
  color: #e2e8f0;
  padding: 6px 9px;
  font-size: 10px;
  line-height: 1.35;
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.04) inset;
}
.meta-item--accent {
  grid-column: 1 / -1;
  border-color: rgba(251, 191, 36, 0.35);
  background: rgba(251, 191, 36, 0.07);
  color: #fde68a;
  font-weight: 600;
  display: flex;
  flex-direction: column;
  gap: 3px;
  align-items: flex-start;
}
.meta-accent-line {
  font-size: 10px;
  line-height: 1.35;
}
.meta-accent-sub {
  font-size: 9px;
  font-weight: 500;
  color: rgba(253, 230, 138, 0.72);
  line-height: 1.3;
}
.quick-actions {
  margin-top: 8px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
:deep(.qa-btn) {
  min-width: 88px !important;
  border-radius: 9px !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}
.quick-actions--inline :deep(.qa-btn) {
  min-width: 76px !important;
  height: 28px !important;
  font-size: 11px !important;
  padding: 0 8px !important;
}
:deep(.qa-btn--copy) {
  background: linear-gradient(135deg, #0284c7, #2563eb) !important;
}
.summary {
  margin-top: 8px;
  color: #93c5fd;
  background: rgba(2, 132, 199, 0.14);
  border: 1px solid rgba(125, 211, 252, 0.28);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
}
</style>
