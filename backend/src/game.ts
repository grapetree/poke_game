import { nanoid } from "nanoid";
import { Card, Player, RoomState, Suit } from "./types";

const SUITS: Suit[] = ["S", "H", "C", "D"];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

/** 升级等级 2～14 与牌面 rank 一致（14 即 A） */
export const levelToTrumpRank = (level: number): string => {
  const n = Math.min(14, Math.max(2, Math.floor(Number(level)) || 2));
  return RANKS[n - 2] ?? "2";
};

const SUIT_ZH: Record<string, string> = { S: "黑桃", H: "红桃", C: "梅花", D: "方块" };

/** 叫主：须同时持大王 + 所选花色的本局级牌（对子） */
/** 具备叫主资格：持大王且至少一花色有本局级牌对子 */
export const getEligibleTrumpCallerIds = (players: Player[], trumpRank: string): string[] => {
  const ids: string[] = [];
  for (const p of players) {
    const hasBigJoker = p.hand.some((c) => c.suit === "J" && c.rank === "BJ");
    if (!hasBigJoker) continue;
    const ok = SUITS.some((suit) => p.hand.filter((c) => c.suit === suit && c.rank === trumpRank).length >= 2);
    if (ok) ids.push(p.id);
  }
  return ids;
};

export const analyzeCallTrumpEligibility = (
  hand: Card[],
  suit: Suit,
  trumpRank: string
): { ok: boolean; reason?: string } => {
  if (!["S", "H", "C", "D"].includes(suit)) return { ok: false, reason: "主花色不合法" };
  const hasBigJoker = hand.some((c) => c.suit === "J" && c.rank === "BJ");
  if (!hasBigJoker) return { ok: false, reason: "叫主须持有大王" };
  const levelPair = hand.filter((c) => c.suit === suit && c.rank === trumpRank);
  if (levelPair.length < 2) {
    const sn = SUIT_ZH[suit] ?? suit;
    return { ok: false, reason: `叫${sn}主须持有该花色${trumpRank}对子（本局级牌）` };
  }
  return { ok: true };
};

const rankValue = (rank: string): number => {
  if (rank === "SJ") return 16;
  if (rank === "BJ") return 17;
  const idx = RANKS.indexOf(rank);
  return idx + 2;
};

export const createDeck = (): Card[] => {
  const cards: Card[] = [];
  for (let d = 0; d < 2; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          id: nanoid(10),
          suit,
          rank,
          value: rankValue(rank)
        });
      }
    }
    cards.push({ id: nanoid(10), suit: "J", rank: "SJ", value: 16 });
    cards.push({ id: nanoid(10), suit: "J", rank: "BJ", value: 17 });
  }
  return shuffle(cards);
};

const shuffle = <T>(arr: T[]): T[] => {
  const clone = [...arr];
  for (let i = clone.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }
  return clone;
};

export const createPlayer = (id: string, name: string, seat: number): Player => ({
  id,
  name: name.trim() || `玩家${seat + 1}`,
  seat,
  hand: [],
  connected: true,
  score: 0,
  level: 2
});

/** 主牌：王、本局级牌（各花色）；若叫了花色主则该花色非级牌点数的牌也为主 */
const isTrump = (card: Card, state: RoomState): boolean =>
  card.suit === "J" || card.rank === state.trumpRank || (state.trumpSuit !== null && card.suit === state.trumpSuit);

const effectiveSuit = (card: Card, state: RoomState): Suit => {
  return isTrump(card, state) ? "J" : card.suit;
};

const groupCardsByFace = (cards: Card[]) => {
  const map = new Map<string, Card[]>();
  for (const c of cards) {
    const key = `${c.suit}:${c.rank}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)?.push(c);
  }
  return map;
};

const pairCount = (cards: Card[]): number => {
  let count = 0;
  for (const group of groupCardsByFace(cards).values()) {
    count += Math.floor(group.length / 2);
  }
  return count;
};

const isAllPairs = (cards: Card[]): boolean => {
  if (!cards.length || cards.length % 2 !== 0) return false;
  for (const group of groupCardsByFace(cards).values()) {
    if (group.length % 2 !== 0) return false;
  }
  return true;
};

const isConsecutive = (nums: number[]): boolean => {
  if (nums.length <= 1) return true;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[i - 1] + 1) return false;
  }
  return true;
};

const tractorLength = (cards: Card[]): number => {
  if (!isAllPairs(cards) || cards.length < 4) return 0;
  const grouped = groupCardsByFace(cards);
  const vals: number[] = [];
  for (const group of grouped.values()) {
    if (group.length !== 2) return 0;
    vals.push(group[0].value);
  }
  vals.sort((a, b) => a - b);
  return isConsecutive(vals) ? vals.length : 0;
};

const maxConsecutivePairRun = (cards: Card[]): number => {
  const grouped = groupCardsByFace(cards);
  const vals: number[] = [];
  for (const group of grouped.values()) {
    if (group.length >= 2) vals.push(group[0].value);
  }
  if (!vals.length) return 0;
  vals.sort((a, b) => a - b);
  let best = 1;
  let cur = 1;
  for (let i = 1; i < vals.length; i++) {
    if (vals[i] === vals[i - 1] + 1) {
      cur += 1;
      best = Math.max(best, cur);
    } else if (vals[i] !== vals[i - 1]) {
      cur = 1;
    }
  }
  return best;
};

const pairStrengthSeries = (cards: Card[], state: RoomState, leadSuit: Suit): number[] => {
  const grouped = groupCardsByFace(cards);
  const series: number[] = [];
  for (const group of grouped.values()) {
    const pairNum = Math.floor(group.length / 2);
    for (let i = 0; i < pairNum; i++) {
      series.push(cardPower(group[0], state, leadSuit));
    }
  }
  return series.sort((a, b) => b - a);
};

const compareSeries = (a: number[], b: number[]): number => {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] === b[i]) continue;
    return a[i] - b[i];
  }
  return a.length - b.length;
};

const playType = (cards: Card[]): "single" | "pairs" | "tractor" | "mixed" => {
  if (cards.length === 1) return "single";
  if (!isAllPairs(cards)) return "mixed";
  if (tractorLength(cards) >= 2) return "tractor";
  return "pairs";
};

export const describePlayType = (cards: Card[]): string => {
  const type = playType(cards);
  if (type === "single") return "单张";
  if (type === "pairs") return `对子组(${Math.floor(cards.length / 2)}对)`;
  if (type === "tractor") return `拖拉机(${Math.floor(cards.length / 2)}连对)`;
  return `${cards.length}张甩牌`;
};

const cardPower = (card: Card, state: RoomState, leadSuit: Suit | null): number => {
  if (card.suit === "J" && card.rank === "BJ") return 1000;
  if (card.suit === "J" && card.rank === "SJ") return 900;
  const trump = isTrump(card, state);
  const base = card.value;
  if (trump) return 600 + base;
  if (leadSuit && effectiveSuit(card, state) === leadSuit) return 300 + base;
  return base;
};

export const removeCardFromHand = (player: Player, cardId: string): Card | null => {
  const idx = player.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return null;
  const [card] = player.hand.splice(idx, 1);
  return card;
};

export const determineTrickWinner = (state: RoomState): string => {
  const leadPlay = state.trick[0];
  const leadCard = leadPlay.cards[0];
  const leadSuit = effectiveSuit(leadCard, state);
  const leadType = playType(leadPlay.cards);
  let winner = leadPlay;
  const maxPower = (cards: Card[]) => Math.max(...cards.map((c) => cardPower(c, state, leadSuit)));
  for (const play of state.trick.slice(1)) {
    if (leadType === "tractor") {
      const contender = playType(play.cards) === "tractor"
        && play.cards.every((c) => effectiveSuit(c, state) === leadSuit)
        && tractorLength(play.cards) === tractorLength(leadPlay.cards);
      if (!contender) continue;
      if (
        compareSeries(
          pairStrengthSeries(play.cards, state, leadSuit),
          pairStrengthSeries(winner.cards, state, leadSuit)
        ) > 0
      ) {
        winner = play;
      }
      continue;
    }
    if (leadType === "pairs") {
      const contender = isAllPairs(play.cards)
        && play.cards.every((c) => effectiveSuit(c, state) === leadSuit)
        && pairCount(play.cards) === pairCount(leadPlay.cards);
      if (!contender) continue;
      if (
        compareSeries(
          pairStrengthSeries(play.cards, state, leadSuit),
          pairStrengthSeries(winner.cards, state, leadSuit)
        ) > 0
      ) {
        winner = play;
      }
      continue;
    }
    if (maxPower(play.cards) > maxPower(winner.cards)) {
      winner = play;
    }
  }
  return winner.playerId;
};

export const getLeadSuit = (state: RoomState): Suit | null => {
  const lead = state.trick[0]?.cards?.[0];
  if (!lead) return null;
  return effectiveSuit(lead, state);
};

export const canPlayCardInRoom = (player: Player, card: Card, state: RoomState): boolean => {
  const leadSuit = getLeadSuit(state);
  if (!leadSuit) return true;
  const hasLead = player.hand.some((c) => effectiveSuit(c, state) === leadSuit);
  if (!hasLead) return true;
  return effectiveSuit(card, state) === leadSuit;
};

export const canPlayCardsInRoom = (
  player: Player,
  cards: Card[],
  state: RoomState,
  expectedCount: number | null
): boolean => {
  return analyzePlayCardsInRoom(player, cards, state, expectedCount).ok;
};

export const analyzePlayCardsInRoom = (
  player: Player,
  cards: Card[],
  state: RoomState,
  expectedCount: number | null
): { ok: boolean; reason?: string } => {
  if (!cards.length) return { ok: false, reason: "至少选择1张牌" };
  const leadSuit = getLeadSuit(state);
  const hasLeadCards = leadSuit
    ? player.hand.filter((c) => effectiveSuit(c, state) === leadSuit).length
    : 0;
  /** 手中该花色不足本轮张数时，允许「跟牌 + 垫牌」混合（垫牌可为其他有效花色）。 */
  const allowMixedFollow =
    !!leadSuit && expectedCount !== null && hasLeadCards < expectedCount;

  if (!allowMixedFollow) {
    const ownSuit = effectiveSuit(cards[0], state);
    if (!cards.every((c) => effectiveSuit(c, state) === ownSuit)) {
      return { ok: false, reason: "同次出牌必须为同一花色/主牌" };
    }
  }

  if (expectedCount !== null && cards.length !== expectedCount) {
    return { ok: false, reason: `本轮需出${expectedCount}张牌` };
  }
  if (!leadSuit) return { ok: true };
  const playedLeadCount = cards.filter((c) => effectiveSuit(c, state) === leadSuit).length;
  if (hasLeadCards >= cards.length) {
    if (playedLeadCount !== cards.length) {
      return { ok: false, reason: "你有同花色牌，必须全部跟牌" };
    }
  } else if (playedLeadCount !== hasLeadCards) {
    return { ok: false, reason: `需先跟完同花色（你可跟${hasLeadCards}张）` };
  }

  const leadCards = state.trick[0]?.cards ?? [];
  if (!leadCards.length || !isAllPairs(leadCards)) return { ok: true };
  const needPairs = Math.floor(cards.length / 2);
  const handLeadCards = player.hand.filter((c) => effectiveSuit(c, state) === leadSuit);
  const maxLeadPairs = pairCount(handLeadCards);
  const requiredPairs = Math.min(maxLeadPairs, needPairs);
  const playedLeadCards = cards.filter((c) => effectiveSuit(c, state) === leadSuit);
  const playedPairs = pairCount(playedLeadCards);
  if (playedPairs < requiredPairs) {
    return { ok: false, reason: `需跟至少${requiredPairs}对（当前${playedPairs}对）` };
  }

  if (playType(leadCards) !== "tractor") return { ok: true };
  const leadTractorLen = tractorLength(leadCards);
  const maxRunInHand = maxConsecutivePairRun(handLeadCards);
  const requiredRun = Math.min(maxRunInHand, leadTractorLen);
  const playedRun = maxConsecutivePairRun(playedLeadCards);
  if (playedRun < requiredRun) {
    return { ok: false, reason: `需跟至少${requiredRun}连对（当前${playedRun}连对）` };
  }
  return { ok: true };
};

export const calcTrickScore = (cards: Card[]): number => {
  let points = 0;
  for (const c of cards) {
    if (c.rank === "5") points += 5;
    if (c.rank === "10" || c.rank === "K") points += 10;
  }
  return points;
};
