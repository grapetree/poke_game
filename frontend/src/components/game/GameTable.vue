<script setup lang="ts">
import { computed, ref } from "vue";

const props = withDefaults(
  defineProps<{
    me: any;
    playersByPos: Record<string, any>;
    trickByPos: Record<string, any[] | null>;
    trickHistory: any[][];
    trickWinners: string[];
    currentTurnPos: "self" | "left" | "top" | "right" | null;
    lastWinnerPos: "self" | "left" | "top" | "right" | null;
    /** 叫主阶段：桌心提示 + 庄家位高亮 */
    trumpBiddingOpen?: boolean;
    dealerSeat?: number;
    dealerDisplayName?: string;
    avatarBySeat: (seat: number) => string;
    cardImage: (card: any) => string;
    posLabel: Record<string, string>;
  }>(),
  {
    trumpBiddingOpen: false,
    dealerSeat: -1,
    dealerDisplayName: ""
  }
);

const isDealerSeat = (seat: number | undefined) =>
  props.trumpBiddingOpen && props.dealerSeat !== undefined && props.dealerSeat >= 0 && seat === props.dealerSeat;

const isSelfDealer = computed(
  () =>
    !!props.trumpBiddingOpen &&
    props.dealerSeat !== undefined &&
    props.dealerSeat >= 0 &&
    props.me?.seat === props.dealerSeat
);

const isAllySeat = (seat: number | undefined) => {
  if (seat === undefined || seat < 0) return false;
  const meSeat = props.me?.seat;
  if (meSeat === undefined || meSeat < 0) return false;
  return seat % 2 === meSeat % 2;
};
const relationLabel = (seat: number | undefined) => {
  if (seat === undefined || seat < 0) return "";
  if (props.me?.seat === seat) return "我";
  return isAllySeat(seat) ? "队友" : "对手";
};

const expandedPos = ref<"self" | "left" | "top" | "right" | null>(null);
const showHistory = ref(false);
const detailSortMode = ref<"origin" | "power">("origin");
const expandedCards = computed(() => {
  if (!expandedPos.value) return [];
  return props.trickByPos?.[expandedPos.value] ?? [];
});
const viewedExpandedCards = computed(() => {
  const cards = [...expandedCards.value];
  if (detailSortMode.value === "origin") return cards;
  return cards.sort((a, b) => {
    const av = Number(a?.value ?? -999);
    const bv = Number(b?.value ?? -999);
    if (av !== bv) return bv - av;
    return String(a?.id ?? "").localeCompare(String(b?.id ?? ""));
  });
});
const playerPosById = computed(() => {
  const map: Record<string, "self" | "left" | "top" | "right"> = {} as any;
  (["self", "left", "top", "right"] as const).forEach((pos) => {
    const p = props.playersByPos?.[pos];
    if (p?.id) map[p.id] = pos;
  });
  return map;
});
const recentTricks = computed(() => {
  const src = Array.isArray(props.trickHistory) ? props.trickHistory : [];
  return src.slice(-3).reverse();
});
const recentWinnerIds = computed(() => {
  const src = Array.isArray(props.trickWinners) ? props.trickWinners : [];
  return src.slice(-3).reverse();
});
const historyPosOrder: Array<"self" | "left" | "top" | "right"> = ["self", "left", "top", "right"];
const normalizedRecentTricks = computed(() => {
  return recentTricks.value.map((trick) => {
    const byPos: Record<"self" | "left" | "top" | "right", any | null> = {
      self: null,
      left: null,
      top: null,
      right: null
    };
    (trick || []).forEach((play: any) => {
      const pos = playerPosById.value[play.playerId];
      if (pos) byPos[pos] = play;
    });
    return byPos;
  });
});
const toggleExpand = (pos: "self" | "left" | "top" | "right") => {
  const cards = props.trickByPos?.[pos] ?? [];
  if (!cards.length) return;
  expandedPos.value = expandedPos.value === pos ? null : pos;
};
const closeExpand = () => {
  expandedPos.value = null;
  detailSortMode.value = "origin";
};
const toPlayTypeText = (cards: any[]) => {
  if (!cards?.length) return "-";
  const byFace = new Map<string, number>();
  cards.forEach((c) => {
    const key = `${c.suit}:${c.rank}`;
    byFace.set(key, (byFace.get(key) || 0) + 1);
  });
  const allPairs = cards.length % 2 === 0 && Array.from(byFace.values()).every((n) => n % 2 === 0);
  if (cards.length === 1) return "单张";
  if (!allPairs) return `${cards.length}张甩牌`;
  const vals = Array.from(byFace.keys())
    .map((k) => {
      const [suit, rank] = k.split(":");
      const sample = cards.find((c) => c.suit === suit && c.rank === rank);
      return sample?.value ?? -999;
    })
    .sort((a, b) => a - b);
  const consecutive = vals.every((v, i) => i === 0 || v === vals[i - 1] + 1);
  if (cards.length >= 4 && consecutive) return `拖拉机(${cards.length / 2}连对)`;
  return `${cards.length / 2}对`;
};
const pairedCardIds = computed(() => {
  const ids = new Set<string>();
  const cards = expandedCards.value ?? [];
  const byFace = new Map<string, any[]>();
  cards.forEach((c) => {
    const key = `${c.suit}:${c.rank}`;
    if (!byFace.has(key)) byFace.set(key, []);
    byFace.get(key)?.push(c);
  });
  byFace.forEach((list) => {
    if (list.length >= 2) list.forEach((c) => ids.add(c.id));
  });
  return ids;
});
const trickFanStyle = (idx: number) => ({
  left: `${idx * 14}px`,
  top: `${Math.abs(idx - 1.5) * 2}px`,
  transform: `rotate(${(idx - 1.5) * 6}deg)`,
  zIndex: idx + 1
});
</script>

<template>
  <div class="table-wrap" v-if="me">
    <div class="seat-board">
      <div
        class="seat top"
        :class="{
          active: currentTurnPos === 'top',
          winner: lastWinnerPos === 'top',
          'is-dealer': isDealerSeat(playersByPos.top?.seat),
          ally: isAllySeat(playersByPos.top?.seat)
        }"
        v-if="playersByPos.top"
      >
        <img class="avatar" :src="avatarBySeat(playersByPos.top.seat)" alt="" />
        <div class="seat-info">
          <span>
            {{ posLabel.top }} · {{ playersByPos.top.name }}
            <em class="rel-badge" :class="{ ally: isAllySeat(playersByPos.top?.seat), self: playersByPos.top?.seat === me?.seat }">
              {{ relationLabel(playersByPos.top?.seat) }}
            </em>
          </span>
          <span class="sub">Lv{{ playersByPos.top.level }} · 手牌{{ playersByPos.top.hand.length }}</span>
        </div>
      </div>
      <div
        class="seat left"
        :class="{
          active: currentTurnPos === 'left',
          winner: lastWinnerPos === 'left',
          'is-dealer': isDealerSeat(playersByPos.left?.seat),
          ally: isAllySeat(playersByPos.left?.seat)
        }"
        v-if="playersByPos.left"
      >
        <img class="avatar" :src="avatarBySeat(playersByPos.left.seat)" alt="" />
        <div class="seat-info">
          <span>
            {{ posLabel.left }} · {{ playersByPos.left.name }}
            <em class="rel-badge" :class="{ ally: isAllySeat(playersByPos.left?.seat), self: playersByPos.left?.seat === me?.seat }">
              {{ relationLabel(playersByPos.left?.seat) }}
            </em>
          </span>
          <span class="sub">Lv{{ playersByPos.left.level }} · 手牌{{ playersByPos.left.hand.length }}</span>
        </div>
      </div>
      <div
        class="seat right"
        :class="{
          active: currentTurnPos === 'right',
          winner: lastWinnerPos === 'right',
          'is-dealer': isDealerSeat(playersByPos.right?.seat),
          ally: isAllySeat(playersByPos.right?.seat)
        }"
        v-if="playersByPos.right"
      >
        <img class="avatar" :src="avatarBySeat(playersByPos.right.seat)" alt="" />
        <div class="seat-info">
          <span>
            {{ posLabel.right }} · {{ playersByPos.right.name }}
            <em class="rel-badge" :class="{ ally: isAllySeat(playersByPos.right?.seat), self: playersByPos.right?.seat === me?.seat }">
              {{ relationLabel(playersByPos.right?.seat) }}
            </em>
          </span>
          <span class="sub">Lv{{ playersByPos.right.level }} · 手牌{{ playersByPos.right.hand.length }}</span>
        </div>
      </div>
      <div
        class="seat self"
        :class="{
          active: currentTurnPos === 'self',
          winner: lastWinnerPos === 'self',
          'is-dealer': isDealerSeat(playersByPos.self?.seat),
          ally: isAllySeat(playersByPos.self?.seat)
        }"
        v-if="playersByPos.self"
      >
        <img class="avatar" :src="avatarBySeat(playersByPos.self.seat)" alt="" />
        <div class="seat-info">
          <span>
            {{ posLabel.self }} · {{ playersByPos.self.name }}
            <em class="rel-badge self">{{ relationLabel(playersByPos.self?.seat) }}</em>
          </span>
          <span class="sub">Lv{{ playersByPos.self.level }} · 分数{{ playersByPos.self.score }}</span>
        </div>
      </div>
    </div>

    <div class="center-trick">
      <div class="trick-pos top clickable" v-if="trickByPos.top?.length" @click="toggleExpand('top')">
        <div class="trick-fan">
          <img
            v-for="(c, idx) in trickByPos.top.slice(0, 4)"
            :key="c.id"
            class="trick-card pop-in fan-card from-top"
            :style="trickFanStyle(idx)"
            :src="cardImage(c)"
            alt=""
          />
        </div>
        <span class="stack-count" v-if="trickByPos.top.length > 1">x{{ trickByPos.top.length }}</span>
      </div>
      <div class="trick-pos left clickable" v-if="trickByPos.left?.length" @click="toggleExpand('left')">
        <div class="trick-fan">
          <img
            v-for="(c, idx) in trickByPos.left.slice(0, 4)"
            :key="c.id"
            class="trick-card pop-in fan-card from-left"
            :style="trickFanStyle(idx)"
            :src="cardImage(c)"
            alt=""
          />
        </div>
        <span class="stack-count" v-if="trickByPos.left.length > 1">x{{ trickByPos.left.length }}</span>
      </div>
      <div class="trick-pos right clickable" v-if="trickByPos.right?.length" @click="toggleExpand('right')">
        <div class="trick-fan">
          <img
            v-for="(c, idx) in trickByPos.right.slice(0, 4)"
            :key="c.id"
            class="trick-card pop-in fan-card from-right"
            :style="trickFanStyle(idx)"
            :src="cardImage(c)"
            alt=""
          />
        </div>
        <span class="stack-count" v-if="trickByPos.right.length > 1">x{{ trickByPos.right.length }}</span>
      </div>
      <div class="trick-pos self clickable" v-if="trickByPos.self?.length" @click="toggleExpand('self')">
        <div class="trick-fan">
          <img
            v-for="(c, idx) in trickByPos.self.slice(0, 4)"
            :key="c.id"
            class="trick-card pop-in fan-card from-self"
            :style="trickFanStyle(idx)"
            :src="cardImage(c)"
            alt=""
          />
        </div>
        <span class="stack-count" v-if="trickByPos.self.length > 1">x{{ trickByPos.self.length }}</span>
      </div>
      <div class="trick-center-label" v-if="!trumpBiddingOpen">
        <div>当前牌墩</div>
        <div class="trick-tip">点击已出牌可查看详情</div>
        <button class="history-btn" v-if="recentTricks.length" @click.stop="showHistory = true">近3墩</button>
      </div>
      <div class="bid-phase-center" v-else>
        <div class="bid-phase-chip">叫主中</div>
        <div class="bid-phase-one">庄家 {{ dealerDisplayName || "—" }} · 操作见顶栏</div>
      </div>
    </div>

    <div v-if="expandedPos && expandedCards.length" class="trick-viewer-mask" @click="closeExpand">
      <div class="trick-viewer" @click.stop>
        <div class="viewer-title">{{ posLabel[expandedPos] }}本轮已出（{{ expandedCards.length }}）</div>
        <div class="viewer-type">牌型：{{ toPlayTypeText(expandedCards) }}</div>
        <div class="viewer-tools">
          <button class="viewer-tool-btn" :class="{ active: detailSortMode === 'origin' }" @click="detailSortMode = 'origin'">原顺序</button>
          <button class="viewer-tool-btn" :class="{ active: detailSortMode === 'power' }" @click="detailSortMode = 'power'">强牌优先</button>
        </div>
        <div class="viewer-cards">
          <img
            v-for="c in viewedExpandedCards"
            :key="c.id"
            class="viewer-card"
            :class="{ pair: pairedCardIds.has(c.id) }"
            :src="cardImage(c)"
            alt=""
          />
        </div>
        <div class="viewer-note" v-if="pairedCardIds.size">已高亮对子/连对牌面</div>
        <button class="viewer-close" @click="closeExpand">关闭</button>
      </div>
    </div>

    <div v-if="showHistory" class="trick-viewer-mask" @click="showHistory = false">
      <div class="history-viewer" @click.stop>
        <div class="viewer-title">近3墩回看</div>
        <div class="history-list" v-if="normalizedRecentTricks.length">
          <div class="history-item" v-for="(trickByPos, tIdx) in normalizedRecentTricks" :key="tIdx">
            <div class="history-label">最近第{{ tIdx + 1 }}墩</div>
            <div class="history-row" v-for="pos in historyPosOrder" :key="pos">
              <span class="winner-badge" v-if="recentWinnerIds[tIdx] && playerPosById[recentWinnerIds[tIdx]] === pos">胜</span>
              <span class="history-pos">{{ posLabel[pos] }}</span>
              <span class="history-type">{{ trickByPos[pos]?.cards?.length ? toPlayTypeText(trickByPos[pos].cards) : "-" }}</span>
              <div class="history-cards" v-if="trickByPos[pos]?.cards?.length">
                <img v-for="c in trickByPos[pos].cards" :key="c.id" class="history-card" :src="cardImage(c)" alt="" />
              </div>
              <div class="history-empty" v-else>—</div>
            </div>
          </div>
        </div>
        <button class="viewer-close" @click="showHistory = false">关闭</button>
      </div>
    </div>

    <div class="opponent-backs">
      <div class="opponent-back" v-if="playersByPos.left"><img class="back-img vertical" src="/static/cards/BACK.png" alt="" /><span>{{ playersByPos.left.hand.length }}</span></div>
      <div class="opponent-back" v-if="playersByPos.top"><img class="back-img" src="/static/cards/BACK.png" alt="" /><span>{{ playersByPos.top.hand.length }}</span></div>
      <div class="opponent-back" v-if="playersByPos.right"><img class="back-img vertical" src="/static/cards/BACK.png" alt="" /><span>{{ playersByPos.right.hand.length }}</span></div>
    </div>
  </div>
</template>

<style scoped>
.table-wrap { height: 100%; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.seat-board {
  position: relative;
  flex: 1.05;
  min-height: 0;
  background:
    radial-gradient(ellipse 90% 70% at 50% 50%, rgba(21, 94, 50, 0.12), transparent 55%),
    linear-gradient(165deg, rgba(15, 23, 42, 0.5) 0%, rgba(2, 6, 23, 0.62) 100%);
  border-radius: 14px;
  border: 1px solid rgba(212, 175, 55, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 6px 24px rgba(0, 0, 0, 0.22);
}
.seat {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(145deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.94) 100%);
  padding: 5px 8px;
  border-radius: 11px;
  border: 1px solid rgba(147, 197, 253, 0.32);
  max-width: 42%;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
}
.seat.active { border-color: rgba(56,189,248,.95); box-shadow: 0 0 0 2px rgba(56,189,248,.25), 0 0 14px rgba(56,189,248,.25); }
.seat.winner { border-color: rgba(34,197,94,.9); box-shadow: 0 0 0 2px rgba(34,197,94,.22); }
.seat.ally {
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35), 0 0 0 2px rgba(34, 197, 94, 0.14);
}
.seat.is-dealer {
  border-color: rgba(251, 191, 36, 0.85);
  box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.28), 0 0 18px rgba(251, 191, 36, 0.18);
}
.seat.top { top: 6px; left: 50%; transform: translateX(-50%); }
.seat.left { top: 50%; left: 6px; transform: translateY(-50%); }
.seat.right { top: 50%; right: 6px; transform: translateY(-50%); }
.seat.self { bottom: 6px; left: 50%; transform: translateX(-50%); }
.seat-info { display: flex; flex-direction: column; }
.seat-info span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; line-height: 1.15; }
.rel-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 16px;
  padding: 0 6px;
  margin-left: 6px;
  border-radius: 999px;
  font-size: 10px;
  font-style: normal;
  letter-spacing: 0.06em;
  border: 1px solid rgba(148, 163, 184, 0.45);
  background: rgba(15, 23, 42, 0.78);
  color: #cbd5e1;
  vertical-align: middle;
}
.rel-badge.ally {
  border-color: rgba(74, 222, 128, 0.7);
  background: rgba(34, 197, 94, 0.18);
  color: #dcfce7;
}
.rel-badge.self {
  border-color: rgba(56, 189, 248, 0.75);
  background: rgba(2, 132, 199, 0.22);
  color: #bae6fd;
}
.avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 2px solid rgba(212, 175, 55, 0.35);
  box-shadow: 0 0 0 1px rgba(147, 197, 253, 0.45);
  object-fit: cover;
  flex: 0 0 auto;
}
.sub { display: block; color: #93c5fd; font-size: 10px; margin-top: 1px; }
.center-trick {
  position: relative;
  flex: 1;
  min-height: 0;
  border-radius: 14px;
  background:
    radial-gradient(ellipse 70% 55% at 50% 50%, rgba(56, 189, 248, 0.06), transparent 60%),
    linear-gradient(180deg, rgba(30, 41, 59, 0.72) 0%, rgba(15, 23, 42, 0.82) 100%);
  border: 1px solid rgba(148, 163, 184, 0.22);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 4px 20px rgba(0, 0, 0, 0.25);
}
.trick-pos { position: absolute; width: clamp(40px, 7vw, 50px); }
.trick-pos.clickable { cursor: pointer; }
.trick-pos.top { left: 50%; top: 10px; transform: translateX(-50%); }
.trick-pos.left { left: 16%; top: 50%; transform: translateY(-50%); }
.trick-pos.right { right: 16%; top: 50%; transform: translateY(-50%); }
.trick-pos.self { left: 50%; bottom: 10px; transform: translateX(-50%); }
.trick-card { width: 100%; height: auto; display: block; }
.trick-fan { position: relative; width: 78px; height: 58px; }
.fan-card { position: absolute; width: 42px; transform-origin: center bottom; }
.fan-card.from-top { animation: flyTop .2s ease-out, popIn .18s ease-out; }
.fan-card.from-left { animation: flyLeft .2s ease-out, popIn .18s ease-out; }
.fan-card.from-right { animation: flyRight .2s ease-out, popIn .18s ease-out; }
.fan-card.from-self { animation: flySelf .2s ease-out, popIn .18s ease-out; }
.stack-count {
  position: absolute;
  right: -10px;
  top: -6px;
  font-size: 10px;
  color: #fff;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(147, 197, 253, 0.75);
  border-radius: 999px;
  padding: 1px 5px;
}
.pop-in { animation: popIn .18s ease-out; }
.trick-center-label {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  color: #bae6fd;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45);
}
.bid-phase-center {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  max-width: 88%;
  padding: 6px 10px;
  border-radius: 12px;
  background: linear-gradient(165deg, rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.94));
  border: 1px solid rgba(251, 191, 36, 0.35);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
}
.bid-phase-one {
  font-size: 9px;
  line-height: 1.35;
  color: #cbd5e1;
  font-weight: 500;
  margin-top: 4px;
}
.bid-phase-chip {
  display: inline-block;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #fef3c7;
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.45);
  border-radius: 999px;
  padding: 3px 10px;
  margin-bottom: 4px;
}
.trick-tip { margin-top: 4px; color: #7dd3fc; font-size: 10px; opacity: 0.88; font-weight: 500; }
.history-btn {
  margin-top: 6px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid rgba(125, 211, 252, 0.45);
  background: rgba(2, 132, 199, 0.18);
  color: #bae6fd;
  font-size: 10px;
  padding: 0 10px;
}
.trick-viewer-mask {
  position: absolute;
  inset: 0;
  background: rgba(2, 6, 23, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 12;
}
.trick-viewer {
  width: min(84vw, 420px);
  max-height: 68vh;
  overflow: auto;
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid rgba(147, 197, 253, 0.4);
  border-radius: 12px;
  padding: 10px;
}
.viewer-title { color: #e2e8f0; font-size: 13px; margin-bottom: 8px; }
.viewer-type {
  color: #93c5fd;
  font-size: 12px;
  margin-bottom: 8px;
  background: rgba(2, 132, 199, 0.15);
  border: 1px solid rgba(125, 211, 252, 0.3);
  border-radius: 8px;
  padding: 4px 8px;
}
.viewer-tools { display: flex; gap: 6px; margin-bottom: 8px; }
.viewer-tool-btn {
  height: 24px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.45);
  background: rgba(15, 23, 42, 0.88);
  color: #cbd5e1;
  font-size: 11px;
  padding: 0 10px;
}
.viewer-tool-btn.active {
  border-color: rgba(56, 189, 248, 0.8);
  color: #bae6fd;
  background: rgba(2, 132, 199, 0.22);
}
.viewer-cards { display: flex; flex-wrap: wrap; gap: 6px; }
.viewer-card { width: 54px; border-radius: 6px; }
.viewer-card.pair { outline: 2px solid rgba(34, 197, 94, 0.8); box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2); }
.viewer-note { margin-top: 6px; color: #86efac; font-size: 11px; }
.history-viewer {
  width: min(90vw, 560px);
  max-height: 75vh;
  overflow: auto;
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid rgba(147, 197, 253, 0.4);
  border-radius: 12px;
  padding: 10px;
}
.history-list { display: flex; flex-direction: column; gap: 8px; }
.history-item {
  border: 1px solid rgba(148, 163, 184, 0.3);
  border-radius: 10px;
  padding: 8px;
  background: rgba(2, 6, 23, 0.45);
}
.history-label { font-size: 12px; color: #e2e8f0; margin-bottom: 6px; }
.history-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; border-radius: 8px; padding: 2px 4px; }
.winner-badge {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(34, 197, 94, 0.28);
  border: 1px solid rgba(74, 222, 128, 0.7);
  color: #dcfce7;
  font-size: 10px;
  flex: 0 0 auto;
}
.history-pos { width: 34px; font-size: 11px; color: #93c5fd; }
.history-type { width: 72px; font-size: 11px; color: #cbd5e1; }
.history-cards { display: flex; gap: 3px; flex-wrap: wrap; }
.history-empty { color: #64748b; font-size: 12px; }
.history-card { width: 24px; border-radius: 4px; }
.viewer-close {
  margin-top: 10px;
  width: 100%;
  height: 30px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.45);
  background: rgba(15, 23, 42, 0.9);
  color: #cbd5e1;
  font-size: 12px;
}
.opponent-backs { flex: 0 0 auto; display: flex; justify-content: space-between; padding: 0 3px; }
.opponent-back { display: flex; align-items: center; gap: 5px; color: #cbd5e1; font-size: 12px; }
.back-img { width: 30px; height: 44px; border-radius: 4px; object-fit: cover; }
.back-img.vertical { width: 26px; height: 38px; }
@keyframes popIn {
  from { transform: scale(.84); opacity: .4; }
  to { transform: scale(1); opacity: 1; }
}
@keyframes flyTop {
  from { transform: translateY(-14px); opacity: .3; }
  to { transform: translateY(0); opacity: 1; }
}
@keyframes flyLeft {
  from { transform: translateX(-14px); opacity: .3; }
  to { transform: translateX(0); opacity: 1; }
}
@keyframes flyRight {
  from { transform: translateX(14px); opacity: .3; }
  to { transform: translateX(0); opacity: 1; }
}
@keyframes flySelf {
  from { transform: translateY(14px); opacity: .3; }
  to { transform: translateY(0); opacity: 1; }
}
</style>
