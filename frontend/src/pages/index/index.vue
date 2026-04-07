<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useGameStore } from "../../store/game";
import { setupSocket } from "../../utils/socket";
import GameTopBar from "../../components/game/GameTopBar.vue";
import GameTable from "../../components/game/GameTable.vue";
import GameHandDock from "../../components/game/GameHandDock.vue";
import LiveEventStack from "../../components/game/LiveEventStack.vue";
import LobbyPanel from "../../components/game/LobbyPanel.vue";
import ScorePanel from "../../components/game/ScorePanel.vue";
import OfflineMask from "../../components/game/OfflineMask.vue";
import GuideDialog from "../../components/game/GuideDialog.vue";
import RoundReportDialog from "../../components/game/RoundReportDialog.vue";
import { useToast } from "wot-design-uni";
import { trumpOptions, sound, posLabel } from "./modules/gameViewConstants";
import { cardImage, cardText, avatarBySeat, playFx, showMessage, registerMessageImpl } from "./modules/gameViewHelpers";
import { useGameDerivedState } from "./modules/useGameDerivedState";
import { useGameActions } from "./modules/useGameActions";
import { useGameWatches } from "./modules/useGameWatches";
import { useLiveEvents } from "./modules/useLiveEvents";

const store = useGameStore();
const socket = setupSocket();

const tractorToast = useToast("tractor");
registerMessageImpl((msg, opt) => {
  const duration = opt?.duration ?? (opt?.type === "error" ? 3000 : opt?.type === "success" ? 2200 : 2400);
  const base = { msg, duration, position: "bottom" as const, zIndex: 20000 };
  if (opt?.type === "error") tractorToast.error(base);
  else if (opt?.type === "success") tractorToast.success(base);
  else tractorToast.info(base);
});

// 页面输入与 UI 状态
const name = ref(`玩家${Math.floor(Math.random() * 90 + 10)}`);
const roomCode = ref("");
const audioEnabled = ref(true);
const imgLoadErr = ref<Record<string, boolean>>({});
const showGuide = ref(false);
const showRoundReport = ref(false);
const roundReportText = ref("");
const { liveEvents, pushLiveEvent } = useLiveEvents();

// 网络动作的独立 pending 状态，便于精细控制按钮可用性
const pendingCreateRoom = ref(false);
const pendingJoinRoom = ref(false);
const pendingStartGame = ref(false);
const pendingCallTrump = ref(false);
const pendingPlayCard = ref(false);
const pendingCopyRoom = ref(false);
const pendingLeaveRoom = ref(false);

const {
  me,
  canStart,
  currentTurnName,
  canPlayNow,
  disableLobbyActions,
  hostName,
  myPlayedCards,
  allyTeamScore,
  enemyTeamScore,
  playersByPos,
  trickByPos,
  currentTurnPos,
  lastWinnerPos,
  leadSuit,
  needsMixedFollow,
  playableCardIds,
  followHint,
  eligibleTrumpSuits,
  trumpBiddingHint,
  trumpBiddingOpen,
  dealerDisplayName,
  canConfirmNoTrump,
  isMyTrumpBidTurn,
  isEligibleTrumpCaller,
  hasDeclinedTrumpBid,
  canTrumpBidPassOrSkip,
  cardEffectiveSuit
} = useGameDerivedState(pendingPlayCard, pendingCreateRoom, pendingJoinRoom, pendingLeaveRoom);

const { createRoom, joinRoom, startGame, callTrump, confirmNoTrump, trumpBidPass, playSelected, copyRoomCode, leaveRoom } = useGameActions(
  socket,
  name,
  roomCode,
  audioEnabled,
  pendingCreateRoom,
  pendingJoinRoom,
  pendingStartGame,
  pendingCallTrump,
  pendingPlayCard,
  pendingCopyRoom,
  pendingLeaveRoom,
  sound
);

const onCardImgErr = (cardId: string) => {
  imgLoadErr.value[cardId] = true;
};

const onSelectCard = (cardId: string) => {
  if (!me.value) return;
  const card = me.value.hand.find((c: any) => c.id === cardId);
  if (!card) return;
  const expectedCount = store.room?.trick?.[0]?.cards?.length || null;
  const set = new Set(store.selectedCardIds);
  if (set.has(cardId)) {
    set.delete(cardId);
  } else {
    if (expectedCount && set.size >= expectedCount) {
      showMessage(`本轮需出${expectedCount}张牌`);
      return;
    }
    set.add(cardId);
    // 智能补齐对子：选择一张后，若手中同点同花还有另一张且不超张数，则自动补上。
    const mate = me.value.hand.find((c: any) =>
      c.id !== card.id &&
      !set.has(c.id) &&
      c.suit === card.suit &&
      c.rank === card.rank
    );
    if (mate && (!expectedCount || set.size < expectedCount)) {
      set.add(mate.id);
    }
  }
  store.selectedCardIds = Array.from(set);
  playFx(audioEnabled, sound.click);
};

const onInvalidSelect = () => {
  showMessage("当前不可选择此牌");
};

const getSelectedPlayAnalysis = (): { text: string; error: string } => {
  if (!me.value || !store.selectedCardIds.length) return { text: "", error: "" };
  const selected = me.value.hand.filter((c: any) => store.selectedCardIds.includes(c.id));
  if (!selected.length) return { text: "", error: "" };
  const byFace = new Map<string, number>();
  selected.forEach((c: any) => {
    const key = `${c.suit}:${c.rank}`;
    byFace.set(key, (byFace.get(key) || 0) + 1);
  });
  const isAllPairs = selected.length % 2 === 0 && Array.from(byFace.values()).every((n) => n % 2 === 0);
  if (selected.length === 1) return { text: "已选：单张", error: "" };
  if (!isAllPairs) return { text: `已选：${selected.length}张甩牌`, error: "" };
  const pairValues = Array.from(byFace.entries())
    .filter(([, n]) => n >= 2)
    .map(([key]) => {
      const sample = selected.find((c: any) => `${c.suit}:${c.rank}` === key);
      return sample?.value ?? -999;
    })
    .sort((a, b) => a - b);
  const isConsecutive = pairValues.every((v, i) => i === 0 || v === pairValues[i - 1] + 1);
  if (selected.length >= 4) {
    if (!isConsecutive) {
      return { text: `已选：${selected.length / 2}对`, error: "不是连对：点数不连续" };
    }
    return { text: `已选：拖拉机(${selected.length / 2}连对)`, error: "" };
  }
  return { text: `已选：${selected.length / 2}对`, error: "" };
};

const onPlay = () => {
  const analysis = selectedPlayAnalysis.value;
  if (analysis.error) {
    showMessage(analysis.error, { type: "error" });
    return;
  }
  playSelected();
};
const selectedPlayAnalysis = computed(() => {
  const base = getSelectedPlayAnalysis();
  if (!needsMixedFollow.value || !me.value) return base;
  const ec = store.room?.trick?.[0]?.cards?.length;
  const ls = leadSuit.value;
  if (!ec || !ls) return base;
  const inHand = me.value.hand.filter((c: any) => cardEffectiveSuit(c) === ls).length;
  const pad = ec - inHand;
  const hint =
    inHand === 0 ? `本墩绝门：请任选${ec}张垫牌` : `本墩须出满${ec}张：先跟${inHand}张再垫${pad}张`;
  return { ...base, text: base.text ? `${base.text} · ${hint}` : hint };
});

useGameWatches({
  audioEnabled,
  allyTeamScore,
  enemyTeamScore,
  roundReportText,
  showRoundReport,
  pushLiveEvent,
  soundWin: sound.win,
  me
});

onMounted(() => {
  store.setStatus("等待连接服务器");
});
</script>

<template>
  <div class="page">
    <img class="bg" src="/static/table-bg.png" alt="" />
    <img class="felt" src="/static/table/felt.jpg" alt="" />
    <div
      class="layout"
      :class="{
        'layout-room': !!store.room,
        'layout-started': !!store.room?.started,
        'layout-lobby': !store.room
      }"
    >
      <div class="layout-top">
        <GameTopBar
          :status="store.status"
          :room="store.room"
          :trump-text="store.trumpText"
          :current-turn-name="currentTurnName"
          :host-name="hostName"
          :can-start="canStart"
          :connected="store.connected"
          :audio-enabled="audioEnabled"
          :trump-options="trumpOptions"
          :eligible-trump-suits="eligibleTrumpSuits"
          :trump-bidding-open="trumpBiddingOpen"
          :dealer-display-name="dealerDisplayName"
          :can-confirm-no-trump="canConfirmNoTrump"
          :is-my-trump-bid-turn="isMyTrumpBidTurn"
          :is-eligible-trump-caller="isEligibleTrumpCaller"
          :has-declined-trump-bid="hasDeclinedTrumpBid"
          :can-trump-bid-pass-or-skip="canTrumpBidPassOrSkip"
          :pending-start="pendingStartGame"
          :pending-call-trump="pendingCallTrump"
          :pending-leave-room="pendingLeaveRoom"
          :pending-copy-room="pendingCopyRoom"
          @toggle-audio="audioEnabled = !audioEnabled"
          @start="startGame"
          @call-trump="callTrump"
          @confirm-no-trump="confirmNoTrump"
          @trump-bid-pass="trumpBidPass"
          @copy-room="copyRoomCode"
          @leave-room="leaveRoom"
        />
      </div>
      <LiveEventStack :events="liveEvents" />

      <LobbyPanel
        v-if="!store.room"
        :name="name"
        :room-code="roomCode"
        :disabled="disableLobbyActions"
        :pending-create-room="pendingCreateRoom"
        :pending-join-room="pendingJoinRoom"
        @update:name="(v) => (name = v)"
        @update:roomCode="(v) => (roomCode = v)"
        @create="createRoom"
        @join="joinRoom"
        @open-guide="showGuide = true"
      />
      <div v-else class="game-body">
        <ScorePanel :ally-team-score="allyTeamScore" :enemy-team-score="enemyTeamScore" :my-played-cards="myPlayedCards" />
        <GameTable
          :me="me"
          :players-by-pos="playersByPos"
          :trick-by-pos="trickByPos"
          :trick-history="store.room?.trickHistory || []"
          :trick-winners="store.room?.trickWinners || []"
          :current-turn-pos="currentTurnPos"
          :last-winner-pos="lastWinnerPos"
          :trump-bidding-open="trumpBiddingOpen"
          :dealer-seat="store.room?.dealerSeat ?? -1"
          :dealer-display-name="dealerDisplayName"
          :avatar-by-seat="avatarBySeat"
          :card-image="cardImage"
          :pos-label="posLabel"
        />
      </div>

      <GameHandDock
        v-if="store.room?.started && me"
        :me="me"
        :selected-card-ids="store.selectedCardIds"
        :can-play-now="canPlayNow"
        :playable-card-ids="playableCardIds"
        :follow-hint-card-ids="followHint.cardIds"
        :follow-hint-line="followHint.line"
        :bidding-hint-card-ids="trumpBiddingHint.cardIds"
        :bidding-hint-line="trumpBiddingHint.line"
        :selected-type-text="selectedPlayAnalysis.text"
        :selected-error-text="selectedPlayAnalysis.error"
        :card-image="cardImage"
        :card-text="cardText"
        :img-load-err="imgLoadErr"
        @select="onSelectCard"
        @invalid-select="onInvalidSelect"
        @play="onPlay"
        @card-img-err="onCardImgErr"
      />
      <OfflineMask v-if="store.room && !store.connected" />
      <GuideDialog v-if="showGuide" @close="showGuide = false" />
      <RoundReportDialog v-if="showRoundReport" :text="roundReportText" @close="showRoundReport = false" />
      <wd-toast selector="tractor" position="bottom" />
    </div>
  </div>
</template>

<style>
page,
html,
body {
  background: #070b14;
  color: #f8fafc;
  font-family:
    ui-sans-serif,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    "PingFang SC",
    "Hiragino Sans GB",
    "Microsoft YaHei",
    sans-serif;
  -webkit-font-smoothing: antialiased;
}
page {
  --wot-color-theme: #0ea5e9;
  --wot-color-success: #22c55e;
  --wot-color-danger: #f43f5e;
  --wot-color-warning: #f59e0b;
  --wot-color-info: #38bdf8;
  /* 略缩小组件库默认字号，更接近手游信息密度 */
  --wot-fs-big: 20px;
  --wot-fs-title: 15px;
  --wot-fs-content: 13px;
  --wot-fs-secondary: 12px;
}
</style>

<style scoped>
.page { height: 100dvh; position: relative; overflow: hidden; }
.bg { position: fixed; inset: 0; z-index: 0; opacity: 0.28; width: 100%; height: 100%; object-fit: cover; filter: saturate(1.05) contrast(1.02); }
.felt { position: fixed; inset: 0; z-index: 1; opacity: 0.2; filter: blur(2px); width: 100%; height: 100%; object-fit: cover; mix-blend-mode: multiply; }
.layout { position: relative; z-index: 2; padding: 8px; max-width: 980px; margin: 0 auto; height: 100dvh; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
.layout-lobby { justify-content: flex-start; }
/* 顶栏随内容自然高度，不用内部滚动条，省出高度给牌桌与手牌 */
.layout-top {
  flex: 0 0 auto;
  min-width: 0;
  overflow: visible;
  position: relative;
  z-index: 4;
}
.game-body { flex: 1; min-height: 0; overflow: hidden; }
.layout-started .game-body { flex: 1 1 auto; min-height: 0; }
</style>
