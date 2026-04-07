import { computed, Ref } from "vue";
import { useGameStore } from "../../../store/game";
import { trumpOptions } from "./gameViewConstants";
import { isTrumpBiddingDone } from "../../../utils/roomPhase";

export const useGameDerivedState = (
  pendingPlayCard: Ref<boolean>,
  pendingCreateRoom: Ref<boolean>,
  pendingJoinRoom: Ref<boolean>,
  pendingLeaveRoom: Ref<boolean>
) => {
  const store = useGameStore();

  const me = computed(() => store.me);
  const canStart = computed(() => store.canStart);
  const meSeat = computed(() => me.value?.seat ?? 0);
  const currentTurnName = computed(() => store.currentTurnPlayer?.name || "-");

  const canPlayNow = computed(
    () =>
      !!store.room?.started &&
      isTrumpBiddingDone(store.room) &&
      me.value?.seat === store.room?.currentTurnSeat &&
      !pendingPlayCard.value
  );
  const disableLobbyActions = computed(
    () => pendingCreateRoom.value || pendingJoinRoom.value || pendingLeaveRoom.value
  );

  const hostName = computed(() => {
    const room = store.room;
    if (!room) return "-";
    return room.players.find((p: any) => p.id === room.hostId)?.name || "-";
  });

  const myPlayedCards = computed(() => {
    if (!store.room?.trickHistory || !me.value?.id) return 0;
    return store.room.trickHistory.reduce((sum: number, trick: any[]) => {
      const inTrick = (trick || []).some((t: any) => t.playerId === me.value.id);
      return sum + (inTrick ? 1 : 0);
    }, 0);
  });

  const allyTeamScore = computed(() => {
    if (!store.room || me.value?.seat === undefined) return 0;
    return (store.room.players || [])
      .filter((p: any) => p.seat % 2 === me.value.seat % 2)
      .reduce((sum: number, p: any) => sum + (p.score || 0), 0);
  });

  const enemyTeamScore = computed(() => {
    if (!store.room || me.value?.seat === undefined) return 0;
    return (store.room.players || [])
      .filter((p: any) => p.seat % 2 !== me.value.seat % 2)
      .reduce((sum: number, p: any) => sum + (p.score || 0), 0);
  });

  const toRelativePos = (seat: number) => (seat - meSeat.value + 4) % 4;
  const posKeyBySeat = (seat: number): "self" | "left" | "top" | "right" =>
    (["self", "left", "top", "right"] as const)[toRelativePos(seat)];

  const playersByPos = computed(() => {
    const res: Record<string, any | null> = { self: null, left: null, top: null, right: null };
    (store.room?.players || []).forEach((p: any) => (res[posKeyBySeat(p.seat)] = p));
    return res;
  });

  const trickByPos = computed(() => {
    const res: Record<string, any | null> = { self: null, left: null, top: null, right: null };
    (store.room?.trick || []).forEach((t: any) => {
      const p = store.room.players.find((x: any) => x.id === t.playerId);
      if (p) res[posKeyBySeat(p.seat)] = t.cards;
    });
    return res;
  });

  const currentTurnPos = computed(() => {
    if (!store.room?.started || store.room.currentTurnSeat === undefined) return null;
    return posKeyBySeat(store.room.currentTurnSeat);
  });

  const lastWinnerPos = computed(() => {
    if (!store.room?.lastTrickWinnerId) return null;
    const p = store.room.players.find((x: any) => x.id === store.room.lastTrickWinnerId);
    return p ? posKeyBySeat(p.seat) : null;
  });

  const isTrumpCard = (card: any) => {
    if (!store.room || !isTrumpBiddingDone(store.room)) return false;
    return (
      card.suit === "J" ||
      card.rank === store.room.trumpRank ||
      (!!store.room.trumpSuit && card.suit === store.room.trumpSuit)
    );
  };
  const effectiveSuit = (card: any) => (isTrumpCard(card) ? "J" : card.suit);
  const leadSuit = computed(() => {
    const lead = store.room?.trick?.[0]?.cards?.[0];
    if (!lead) return null;
    return effectiveSuit(lead);
  });
  const expectedTrickCount = computed(() => store.room?.trick?.[0]?.cards?.length ?? 0);
  /** 手中可跟张数不足本轮张数（含绝门）时，允许跟牌与垫牌混选、不必同色。 */
  const needsMixedFollow = computed(() => {
    const hand = Array.isArray(me.value?.hand) ? me.value.hand : [];
    const ec = expectedTrickCount.value;
    const ls = leadSuit.value;
    if (!canPlayNow.value || !ec || !ls) return false;
    const leadInHand = hand.filter((c: any) => effectiveSuit(c) === ls).length;
    return leadInHand < ec;
  });
  /** 手牌均可点选；跟牌/垫牌/主副混选等规则在点「出牌」时由后端校验，避免预选与回合切换时卡死。 */
  const playableCardIds = computed(() => {
    const hand = Array.isArray(me.value?.hand) ? me.value.hand : [];
    return hand.map((c: any) => c.id);
  });

  const followSuitNames: Record<string, string> = { S: "黑桃", H: "红桃", C: "梅花", D: "方块", J: "主牌" };
  /** 轮到自己且本墩有首家时：可跟牌软描边 + 一行说明（不限制点选）。 */
  /** 叫主阶段且轮到你：可点的花色（大王 + 该花色级牌对子） */
  const eligibleTrumpSuits = computed(() => {
    const room = store.room;
    const hand = Array.isArray(me.value?.hand) ? me.value.hand : [];
    if (!room?.started || isTrumpBiddingDone(room)) return trumpOptions;
    if (me.value?.seat !== room.currentTurnSeat) return [];
    const rank = room.trumpRank;
    const hasBigJoker = hand.some((c: any) => c.suit === "J" && c.rank === "BJ");
    return trumpOptions.filter((suit) => {
      const n = hand.filter((c: any) => c.suit === suit && c.rank === rank).length;
      return hasBigJoker && n >= 2;
    });
  });

  /** 未叫主时手牌高亮：大王 + 全部花色的本局级牌张 */
  const trumpBiddingHint = computed(() => {
    const room = store.room;
    const hand = Array.isArray(me.value?.hand) ? me.value.hand : [];
    if (!room?.started || isTrumpBiddingDone(room)) return { cardIds: [] as string[], line: "" };
    const rank = room.trumpRank;
    const cardIds = hand
      .filter(
        (c: any) =>
          (c.suit === "J" && c.rank === "BJ") ||
          (["S", "H", "C", "D"].includes(c.suit) && c.rank === rank)
      )
      .map((c: any) => c.id);
    const line = `琥珀框：大王与本局「${rank}」点 · 手牌单行横滑 · 轮到你时在顶部叫主/不叫/过`;
    return { cardIds, line };
  });

  const followHint = computed(() => {
    const hand = Array.isArray(me.value?.hand) ? me.value.hand : [];
    if (!canPlayNow.value) return { cardIds: [] as string[], line: "" };
    const trick = store.room?.trick;
    if (!trick?.length) return { cardIds: [], line: "" };
    const ls = leadSuit.value;
    const ec = expectedTrickCount.value;
    if (!ls || !ec) return { cardIds: [], line: "" };
    const nm = followSuitNames[ls] ?? ls;
    const leadIds = hand.filter((c: any) => effectiveSuit(c) === ls).map((c: any) => c.id);
    if (leadIds.length === 0) {
      return { cardIds: [], line: `跟牌：绝门，请任选${ec}张垫牌` };
    }
    const line = needsMixedFollow.value
      ? `绿框为可跟${nm}，张数不足时请再选垫牌（共${ec}张）`
      : `绿框为可跟${nm}（须出${ec}张）`;
    return { cardIds: leadIds, line };
  });

  const trumpBiddingOpen = computed(() => !!store.room?.started && !isTrumpBiddingDone(store.room));

  const dealerPlayer = computed(() => {
    const r = store.room;
    if (!r?.players) return null;
    return r.players.find((p: any) => p.seat === r.dealerSeat) ?? null;
  });
  const dealerDisplayName = computed(() => dealerPlayer.value?.name ?? "庄家");
  const amDealer = computed(
    () => me.value?.seat !== undefined && store.room?.dealerSeat === me.value.seat
  );
  /** 有资格叫主的玩家均已「不叫」，或无人有资格 → 庄家才可无主 */
  const allEligibleDeclinedForNoTrump = computed(() => {
    const r = store.room;
    if (!r) return false;
    const eligible: string[] = r.eligibleTrumpCallerIds ?? [];
    const declined: string[] = r.trumpBidDeclinedIds ?? [];
    if (eligible.length === 0) return true;
    return eligible.every((id: string) => declined.includes(id));
  });
  /** 无主开局：庄家，且资格玩家均已不叫（或无人有资格） */
  const canConfirmNoTrump = computed(
    () => trumpBiddingOpen.value && amDealer.value && allEligibleDeclinedForNoTrump.value
  );
  /** 叫主轮次是否轮到自己 */
  const isMyTrumpBidTurn = computed(
    () =>
      !!store.room?.started &&
      !isTrumpBiddingDone(store.room) &&
      me.value?.seat === store.room?.currentTurnSeat
  );
  /** 本家是否属于「有资格叫主」玩家（与后端 eligible 列表一致） */
  const isEligibleTrumpCaller = computed(() => {
    const id = me.value?.id;
    if (!id) return false;
    const list: string[] = store.room?.eligibleTrumpCallerIds ?? [];
    return list.includes(id);
  });
  const hasDeclinedTrumpBid = computed(() => {
    const id = me.value?.id;
    if (!id) return false;
    const list: string[] = store.room?.trumpBidDeclinedIds ?? [];
    return list.includes(id);
  });
  /** 轮到你时可点「不叫」或「过」（pending 由按钮上 :disabled 控制） */
  const canTrumpBidPassOrSkip = computed(() => trumpBiddingOpen.value && isMyTrumpBidTurn.value);

  return {
    me,
    canStart,
    currentTurnName,
    canPlayNow,
    trumpBiddingOpen,
    dealerDisplayName,
    canConfirmNoTrump,
    allEligibleDeclinedForNoTrump,
    isMyTrumpBidTurn,
    isEligibleTrumpCaller,
    hasDeclinedTrumpBid,
    canTrumpBidPassOrSkip,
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
    cardEffectiveSuit: effectiveSuit
  };
};
