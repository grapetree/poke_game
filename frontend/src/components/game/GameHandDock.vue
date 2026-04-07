<script setup lang="ts">
import { computed, ref } from "vue";

const props = defineProps<{
  me: any;
  selectedCardIds: string[];
  canPlayNow: boolean;
  playableCardIds: string[];
  /** 跟牌时可跟花色的牌 id，仅软提示描边，不限制点选 */
  followHintCardIds?: string[];
  followHintLine?: string;
  /** 未叫主时：大王与本局级牌高亮 */
  biddingHintCardIds?: string[];
  biddingHintLine?: string;
  selectedTypeText: string;
  selectedErrorText: string;
  cardImage: (card: any) => string;
  cardText: (card: any) => string;
  imgLoadErr: Record<string, boolean>;
}>();

const emit = defineEmits<{
  (e: "select", cardId: string): void;
  (e: "play"): void;
  (e: "cardImgErr", cardId: string): void;
  (e: "invalidSelect"): void;
}>();

/** 默认展开，避免叠成一坨看起来像「黑框」；需要省地方时再收起 */
const collapsed = ref(false);
const suitOrder: Record<string, number> = { S: 0, H: 1, C: 2, D: 3, J: 4 };
const rankOrder: Record<string, number> = {
  "2": 0, "3": 1, "4": 2, "5": 3, "6": 4, "7": 5, "8": 6, "9": 7, "10": 8, J: 9, Q: 10, K: 11, A: 12, SJ: 13, BJ: 14
};

const sortedHand = computed(() => {
  const hand = Array.isArray(props.me?.hand) ? props.me.hand : [];
  return [...hand].sort((a: any, b: any) => {
    const suitDiff = (suitOrder[a.suit] ?? 99) - (suitOrder[b.suit] ?? 99);
    if (suitDiff !== 0) return suitDiff;
    const rankDiff = (rankOrder[a.rank] ?? 99) - (rankOrder[b.rank] ?? 99);
    if (rankDiff !== 0) return rankDiff;
    return String(a.id).localeCompare(String(b.id));
  });
});

/** 单行展示省纵向空间；过宽时横向滚动浏览 */
const handRows = computed(() => {
  const cards = sortedHand.value;
  return [cards];
});

const useTwoRows = computed(() => handRows.value.length === 2);

/**
 * 横向叠放：负 margin 叠在前一张上。露出宽度 ≈ cardLogicalW + overlap（overlap 为负）。
 * 双行时每行单独按张数算叠放，显著降低单行宽度压力。
 */
const cardLogicalW = 52;

const overlapPxForRow = (rowLen: number) => {
  const total = sortedHand.value.length;
  if (rowLen <= 1) return 0;
  const W = cardLogicalW;
  if (collapsed.value) {
    const tight = Math.min(54, 28 + Math.ceil(total * 1.15));
    return -tight;
  }
  const minReveal =
    rowLen <= 6 ? 22 : rowLen <= 10 ? 26 : rowLen <= 14 ? 30 : rowLen <= 18 ? 34 : rowLen <= 22 ? 38 : rowLen <= 26 ? 42 : 44;
  const raw = -(W - minReveal);
  return Math.max(-(W - 16), Math.min(-8, raw));
};

const cardWrapStyle = (rowIdx: number, idxInRow: number) => {
  const row = handRows.value[rowIdx] ?? [];
  const overlap = overlapPxForRow(row.length);
  return {
    marginLeft: idxInRow === 0 ? "0px" : `${overlap}px`,
    zIndex: rowIdx * 300 + idxInRow + 1
  };
};

/** 每行内扇形；双行时下行略压旋转，避免两排「打架」 */
const cardFanStyle = (rowIdx: number, idxInRow: number, cardId: string, rowLen: number) => {
  const active = props.selectedCardIds.includes(cardId);
  const n = rowLen;
  let lift = 0;
  let rot = 0;
  if (!collapsed.value && n > 1) {
    const mid = (n - 1) / 2;
    const denom = Math.max(mid, 0.001);
    const cap = useTwoRows.value ? (rowIdx === 0 ? 4.2 : 4.8) : n > 18 ? 5.2 : 8.2;
    const maxRot = Math.min(cap, 1.25 + n * (useTwoRows.value ? 0.14 : n > 18 ? 0.12 : 0.2));
    rot = ((idxInRow - mid) / denom) * maxRot;
    const liftScale = useTwoRows.value ? 0.42 : n > 18 ? 0.55 : 0.85;
    lift = Math.pow(Math.abs(idxInRow - mid), 1.08) * liftScale;
  }
  const y = -(lift + (active ? 10 : 0));
  const scale = active ? 1.06 : 1;
  if (!lift && !rot && !active) return {};
  return {
    transform: `translateY(${y}px) rotate(${rot}deg) scale(${scale})`,
    transformOrigin: "50% 100%"
  };
};

const showPanHint = computed(() => sortedHand.value.length >= 14);
const panHintText = computed(() => "左右滑动 · 浏览全部手牌");

/** 已选中的牌始终可点，避免轮到跟牌时预选牌无法撤回。 */
const canSelectCard = (cardId: string) => {
  if (props.selectedCardIds.includes(cardId)) return true;
  if (!props.canPlayNow) return true;
  if (!props.playableCardIds.length) return true;
  return props.playableCardIds.includes(cardId);
};
const onClickCard = (cardId: string) => {
  if (!canSelectCard(cardId)) {
    emit("invalidSelect");
    return;
  }
  emit("select", cardId);
};

const isFollowHint = (cardId: string) => {
  const ids = props.followHintCardIds ?? [];
  return props.canPlayNow && ids.length > 0 && ids.includes(cardId);
};

const isBiddingHint = (cardId: string) => {
  const ids = props.biddingHintCardIds ?? [];
  return ids.length > 0 && ids.includes(cardId);
};
</script>

<template>
  <view class="dock" v-if="me">
    <view class="dock-accent" aria-hidden="true" />
    <view class="dock-head">
      <view class="hand-title">
        <text class="hand-label">手牌</text>
        <text class="hand-count">{{ sortedHand.length }}</text>
        <text v-if="selectedTypeText" class="hand-sub">· {{ selectedTypeText }}</text>
      </view>
      <view class="head-actions">
        <wd-button size="small" type="info" plain hairline @click="collapsed = !collapsed">
          {{ collapsed ? "舒展" : "紧凑" }}
        </wd-button>
        <wd-button
          type="primary"
          size="small"
          :disabled="!canPlayNow || !selectedCardIds.length"
          custom-class="play-wd"
          @click="emit('play')"
        >
          出牌{{ selectedCardIds.length ? `(${selectedCardIds.length})` : "" }}
        </wd-button>
      </view>
    </view>
    <view class="follow-hint-line follow-hint-line--compact" v-if="biddingHintLine">{{ biddingHintLine }}</view>
    <view class="follow-hint-line" v-else-if="followHintLine">{{ followHintLine }}</view>
    <view class="type-error" v-if="selectedErrorText">{{ selectedErrorText }}</view>
    <view class="hand-stage">
      <view v-if="showPanHint" class="hand-pan-hint">{{ panHintText }}</view>
      <view class="hand-rows" :class="{ 'hand-rows--duo': useTwoRows }">
        <view
          v-for="(row, rowIdx) in handRows"
          :key="'r' + rowIdx"
          class="hand-scroll"
          :class="{ collapsed: collapsed, fanned: !collapsed, 'hand-scroll--duo': useTwoRows }"
        >
          <view
            v-for="(c, idx) in row"
            :key="c.id"
            class="card"
            :style="cardWrapStyle(rowIdx, idx)"
            :class="{
              active: selectedCardIds.includes(c.id),
              illegal: canPlayNow && !canSelectCard(c.id),
              'follow-hint': isFollowHint(c.id),
              'bid-hint': isBiddingHint(c.id)
            }"
            @click="onClickCard(c.id)"
          >
            <view class="card-inner" :style="cardFanStyle(rowIdx, idx, c.id, row.length)">
            <!--
              H5：必须用原生 img，uni 的 <image> 在 Web 端常渲染异常（只显示占位背景）。
              小程序 / App：继续用 <image>，由运行时处理本地静态路径。
            -->
            <view v-if="!imgLoadErr[c.id]" class="card-img-box">
              <!-- #ifdef H5 -->
              <img
                class="card-img card-img--native"
                :src="cardImage(c)"
                alt=""
                draggable="false"
                @error="emit('cardImgErr', c.id)"
              />
              <!-- #endif -->
              <!-- #ifndef H5 -->
              <image
                class="card-img"
                :src="cardImage(c)"
                mode="aspectFill"
                @error="emit('cardImgErr', c.id)"
              />
              <!-- #endif -->
            </view>
            <view v-else class="card-fallback">{{ cardText(c) }}</view>
            <view class="card-bevel" />
          </view>
        </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.dock {
  position: relative;
  flex: 0 0 auto;
  overflow: hidden;
  background: linear-gradient(
    168deg,
    rgba(22, 36, 62, 0.96) 0%,
    rgba(8, 14, 32, 0.98) 42%,
    rgba(4, 8, 22, 0.99) 100%
  );
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 16px;
  padding: 8px 10px calc(env(safe-area-inset-bottom) + 10px);
  backdrop-filter: blur(14px);
  box-shadow:
    0 -16px 48px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(255, 255, 255, 0.04) inset,
    0 1px 0 rgba(255, 255, 255, 0.06) inset;
}
.dock-accent {
  position: absolute;
  left: 12%;
  right: 12%;
  top: 0;
  height: 2px;
  border-radius: 0 0 8px 8px;
  background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.55), rgba(56, 189, 248, 0.35), transparent);
  opacity: 0.85;
  pointer-events: none;
}
.dock-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.hand-title {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}
.hand-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: rgba(226, 232, 240, 0.72);
  text-transform: uppercase;
}
.hand-count {
  font-size: 15px;
  font-weight: 800;
  color: #fef3c7;
  text-shadow: 0 0 20px rgba(250, 204, 21, 0.25);
}
.hand-sub {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 500;
}
.head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.follow-hint-line {
  font-size: 10px;
  line-height: 1.35;
  color: #6ee7b7;
  margin-bottom: 6px;
  padding: 5px 10px;
  border-radius: 10px;
  background: rgba(6, 78, 59, 0.28);
  border: 1px solid rgba(52, 211, 153, 0.32);
}
.follow-hint-line--compact {
  font-size: 9px;
  line-height: 1.4;
  color: #a7f3d0;
  padding: 4px 8px;
  margin-bottom: 4px;
  background: rgba(6, 78, 59, 0.2);
  border-color: rgba(52, 211, 153, 0.22);
}
.type-error {
  color: #fca5a5;
  font-size: 11px;
  margin-bottom: 6px;
}
.hand-stage {
  position: relative;
  border-radius: 12px;
  padding: 2px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.02));
}
.hand-stage::before,
.hand-stage::after {
  content: "";
  position: absolute;
  top: 4px;
  bottom: 4px;
  width: 20px;
  z-index: 2;
  pointer-events: none;
  border-radius: 8px;
}
.hand-stage::before {
  left: 4px;
  background: linear-gradient(90deg, rgba(2, 6, 23, 0.72), transparent);
}
.hand-stage::after {
  right: 4px;
  background: linear-gradient(270deg, rgba(2, 6, 23, 0.72), transparent);
}
.hand-rows {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.hand-rows--duo {
  gap: 4px;
}
.hand-pan-hint {
  position: absolute;
  right: 10px;
  top: 6px;
  z-index: 3;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: rgba(186, 230, 253, 0.78);
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(2, 132, 199, 0.2);
  border: 1px solid rgba(125, 211, 252, 0.28);
  pointer-events: none;
}
.hand-scroll {
  display: flex;
  align-items: flex-end;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  scroll-snap-type: x proximity;
  scroll-padding-inline: 12px;
  min-height: clamp(108px, 24vw, 132px);
  padding: 14px 12px 16px;
  border-radius: 10px;
  background:
    radial-gradient(ellipse 130% 90% at 50% 110%, rgba(21, 128, 61, 0.22), transparent 52%),
    radial-gradient(ellipse 80% 50% at 50% 0%, rgba(56, 189, 248, 0.06), transparent 45%),
    linear-gradient(180deg, rgba(30, 41, 59, 0.35) 0%, rgba(2, 6, 23, 0.88) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    inset 0 -12px 28px rgba(0, 0, 0, 0.38);
}
.hand-scroll.fanned {
  padding-top: 20px;
}
.hand-scroll--duo {
  min-height: clamp(100px, 21vw, 124px) !important;
  padding-top: 16px !important;
  padding-bottom: 12px !important;
}
.hand-scroll--duo.fanned {
  padding-top: 16px !important;
}
.hand-scroll::-webkit-scrollbar {
  height: 5px;
}
.hand-scroll::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.5);
  border-radius: 999px;
}
.hand-scroll::-webkit-scrollbar-thumb {
  background: linear-gradient(90deg, rgba(148, 163, 184, 0.35), rgba(56, 189, 248, 0.35));
  border-radius: 999px;
}
.card {
  flex: 0 0 auto;
  width: clamp(48px, 9.2vw, 66px);
  scroll-snap-align: center;
  border-radius: 9px;
  transition: filter 0.18s ease;
}
.card-inner {
  position: relative;
  border-radius: 9px;
  overflow: hidden;
  transition: transform 0.2s cubic-bezier(0.34, 1.35, 0.64, 1), box-shadow 0.2s ease;
  box-shadow:
    0 4px 14px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.12) inset;
}
.card-bevel {
  pointer-events: none;
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
  z-index: 2;
  background: transparent;
}
.card.illegal {
  opacity: 0.4;
  filter: grayscale(0.45) brightness(0.92);
}
.card-img-box {
  position: relative;
  z-index: 1;
  width: 100%;
  padding-bottom: 140%;
  height: 0;
  overflow: hidden;
  background: linear-gradient(160deg, #f1f5f9 0%, #e2e8f0 100%);
}
.card-img {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.card-img--native {
  object-fit: cover;
  user-select: none;
}
.card-fallback {
  width: 100%;
  aspect-ratio: 5 / 7;
  background: linear-gradient(145deg, #f8fafc, #e2e8f0);
  color: #0f172a;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.card.follow-hint:not(.active) .card-inner {
  box-shadow:
    0 0 0 2px rgba(52, 211, 153, 0.65),
    0 4px 14px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.12) inset;
}
.card.bid-hint:not(.active) .card-inner {
  box-shadow:
    0 0 0 2px rgba(251, 191, 36, 0.75),
    0 0 20px rgba(245, 158, 11, 0.2),
    0 4px 14px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.1) inset;
}
.card.active.bid-hint .card-inner {
  box-shadow:
    0 0 0 2px rgba(56, 189, 248, 0.95),
    0 0 0 5px rgba(251, 191, 36, 0.32),
    0 18px 32px rgba(56, 189, 248, 0.2),
    0 8px 20px rgba(0, 0, 0, 0.5);
}
.card.active .card-inner {
  box-shadow:
    0 0 0 2px rgba(56, 189, 248, 0.95),
    0 18px 32px rgba(56, 189, 248, 0.22),
    0 8px 20px rgba(0, 0, 0, 0.5);
}
.card.active.follow-hint .card-inner {
  box-shadow:
    0 0 0 2px rgba(56, 189, 248, 0.95),
    0 0 0 5px rgba(52, 211, 153, 0.28),
    0 18px 32px rgba(56, 189, 248, 0.2),
    0 8px 20px rgba(0, 0, 0, 0.5);
}
:deep(.play-wd) {
  min-width: 88px !important;
  font-weight: 700 !important;
  border-radius: 10px !important;
  box-shadow: 0 4px 14px rgba(14, 165, 233, 0.35) !important;
}
</style>
