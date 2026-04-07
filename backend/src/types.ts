export type Suit = "S" | "H" | "C" | "D" | "J";

export interface Card {
  id: string;
  suit: Suit;
  rank: string;
  value: number;
}

export interface Player {
  id: string;
  name: string;
  seat: number;
  hand: Card[];
  connected: boolean;
  score: number;
  level: number;
}

export interface TrickPlay {
  playerId: string;
  cards: Card[];
}

export interface RoomState {
  id: string;
  players: Player[];
  hostId: string;
  started: boolean;
  currentTurnSeat: number;
  dealerSeat: number;
  trumpSuit: Suit | null;
  trumpRank: string;
  /** 叫主阶段结束：已叫花色主，或已确认无主（无主时 trumpSuit 仍为 null，级牌+王为主） */
  trumpBidComplete: boolean;
  /** 开局时具备叫主资格（大王+某花色本局级牌对子）的玩家 id */
  eligibleTrumpCallerIds?: string[];
  /** 已点「不叫」的资格玩家 id（均不叫后庄家才可无主） */
  trumpBidDeclinedIds?: string[];
  calledBy?: string;
  trick: TrickPlay[];
  trickHistory: TrickPlay[][];
  trickWinners: string[];
  bottomCards: Card[];
  round: number;
  lastTrickWinnerId?: string;
  lastTrickScore?: number;
  roundSummary?: string;
}
