<script setup lang="ts">
interface RoomLike {
  started: boolean;
}

defineProps<{
  room: RoomLike;
  trumpBiddingOpen: boolean;
  canStart: boolean;
  trumpOptions: string[];
  eligibleTrumpSuits: string[];
  canConfirmNoTrump: boolean;
  isMyTrumpBidTurn: boolean;
  isEligibleTrumpCaller: boolean;
  hasDeclinedTrumpBid: boolean;
  canTrumpBidPassOrSkip: boolean;
  dealerDisplayName: string;
  pendingStart: boolean;
  pendingCallTrump: boolean;
}>();

const emit = defineEmits<{
  (e: "start"): void;
  (e: "callTrump", suit: string): void;
  (e: "confirmNoTrump"): void;
  (e: "trumpBidPass"): void;
}>();

const suitLabel: Record<string, string> = { S: "♠", H: "♥", C: "♣", D: "♦" };
const suitTitle: Record<string, string> = { S: "黑桃", H: "红桃", C: "梅花", D: "方块" };
</script>

<template>
  <view class="actions">
    <wd-button
      v-if="!room.started"
      type="primary"
      block
      :disabled="!canStart || pendingStart"
      :loading="pendingStart"
      custom-class="start-wd"
      @click="emit('start')"
    >
      {{ pendingStart ? "开局中..." : canStart ? "开始对局" : "等待房主开始" }}
    </wd-button>

    <view
      v-else-if="trumpBiddingOpen"
      class="trump"
      title="大王且某花色有本局级牌对子可点花色；轮叫，资格者均需不叫后庄家才可无主"
    >
      <text v-if="pendingCallTrump" class="trump-status">提交中…</text>

      <view class="trump-compact">
        <view class="trump-row-all">
          <text class="trump-mini-tag">全员</text>
          <wd-button
            v-for="s in trumpOptions"
            :key="s"
            size="small"
            type="success"
            plain
            hairline
            :disabled="pendingCallTrump || !isMyTrumpBidTurn || !eligibleTrumpSuits.includes(s)"
            :custom-class="[
              'trump-suit',
              'trump-suit--hero',
              !eligibleTrumpSuits.includes(s) ? 'trump-suit--locked' : ''
            ].join(' ')"
            :title="suitTitle[s] || s"
            @click="emit('callTrump', s)"
          >
            {{ suitLabel[s] || s }}
          </wd-button>
          <text class="trump-mini-tag trump-mini-tag--dealer">庄家</text>
          <wd-button
            size="small"
            type="warning"
            plain
            hairline
            :disabled="pendingCallTrump || !canConfirmNoTrump"
            :custom-class="['no-trump-wd', 'no-trump-wd--hero', !canConfirmNoTrump ? 'no-trump-wd--locked' : ''].join(' ')"
            @click="emit('confirmNoTrump')"
          >
            {{ canConfirmNoTrump ? "无主开局" : "无主" }}
          </wd-button>
        </view>

        <view v-if="canTrumpBidPassOrSkip" class="trump-pass-row">
          <wd-button
            v-if="isEligibleTrumpCaller && !hasDeclinedTrumpBid"
            size="small"
            type="info"
            plain
            hairline
            custom-class="pass-wd pass-wd--hero"
            :disabled="pendingCallTrump"
            @click="emit('trumpBidPass')"
          >
            不叫
          </wd-button>
          <wd-button
            v-else-if="!isEligibleTrumpCaller"
            size="small"
            type="info"
            plain
            hairline
            custom-class="pass-wd pass-wd--hero"
            :disabled="pendingCallTrump"
            @click="emit('trumpBidPass')"
          >
            过
          </wd-button>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.actions {
  margin: 2px 0 0;
}
:deep(.start-wd) {
  height: 38px !important;
  font-weight: 700 !important;
  border-radius: 11px !important;
  box-shadow: 0 4px 14px rgba(14, 165, 233, 0.28);
  font-size: 14px !important;
}
:deep(.start-wd.is-disabled) {
  opacity: 1 !important;
  background: rgba(30, 41, 59, 0.95) !important;
  color: #94a3b8 !important;
  border: 1px solid rgba(148, 163, 184, 0.35) !important;
  box-shadow: none !important;
}
.trump {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.trump-compact {
  padding: 6px 8px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(56, 189, 248, 0.22);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
}
.trump-row-all {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.trump-pass-row {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid rgba(148, 163, 184, 0.15);
  display: flex;
  justify-content: center;
}
.trump-mini-tag {
  font-size: 8px;
  font-weight: 800;
  letter-spacing: 0.03em;
  padding: 1px 5px;
  border-radius: 999px;
  color: #a5f3fc;
  background: rgba(34, 211, 238, 0.14);
  border: 1px solid rgba(34, 211, 238, 0.35);
  line-height: 1.15;
  flex: 0 0 auto;
}
.trump-mini-tag--dealer {
  color: #fef3c7;
  background: rgba(245, 158, 11, 0.2);
  border-color: rgba(251, 191, 36, 0.45);
  margin-left: 2px;
}
:deep(.trump-suit--hero) {
  min-width: 38px !important;
  width: 38px !important;
  height: 32px !important;
  padding: 0 !important;
  font-size: 16px !important;
  line-height: 1 !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
  border-width: 2px !important;
  box-shadow:
    0 0 0 1px rgba(34, 197, 94, 0.35),
    0 4px 14px rgba(34, 197, 94, 0.25),
    0 0 20px rgba(52, 211, 153, 0.12) !important;
}
:deep(.trump-suit--locked) {
  opacity: 0.45 !important;
  filter: grayscale(0.4);
  box-shadow: none !important;
}
:deep(.no-trump-wd--hero) {
  min-width: 88px !important;
  height: 32px !important;
  font-weight: 800 !important;
  font-size: 13px !important;
  border-radius: 8px !important;
  padding: 0 10px !important;
  border-width: 2px !important;
  letter-spacing: 0.06em;
  box-shadow:
    0 0 0 1px rgba(251, 191, 36, 0.45),
    0 4px 16px rgba(245, 158, 11, 0.28),
    0 0 22px rgba(251, 191, 36, 0.12) !important;
}
:deep(.no-trump-wd--locked) {
  opacity: 0.5 !important;
  box-shadow: none !important;
}
:deep(.pass-wd--hero) {
  min-width: 120px !important;
  height: 30px !important;
  font-weight: 800 !important;
  font-size: 13px !important;
  border-radius: 999px !important;
  border-width: 2px !important;
  box-shadow: 0 4px 12px rgba(56, 189, 248, 0.2) !important;
}
.trump-status {
  font-size: 9px;
  color: #93c5fd;
  font-weight: 600;
}
</style>
