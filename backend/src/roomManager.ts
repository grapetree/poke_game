import { nanoid } from "nanoid";
import { Server } from "socket.io";
import {
  calcTrickScore,
  analyzePlayCardsInRoom,
  analyzeCallTrumpEligibility,
  createDeck,
  createPlayer,
  determineTrickWinner,
  describePlayType,
  getLeadSuit,
  getEligibleTrumpCallerIds,
  levelToTrumpRank,
  removeCardFromHand
} from "./game";
import { Card, Player, RoomState, Suit } from "./types";

const MAX_PLAYERS = 4;

export class RoomManager {
  private rooms = new Map<string, RoomState>();
  private playerToRoom = new Map<string, string>();

  constructor(private io: Server) {}

  public createRoom(socketId: string, name: string): RoomState {
    // Ensure one player only stays in one room.
    this.leaveRoom(socketId);
    const roomId = nanoid(6).toUpperCase();
    const host = createPlayer(socketId, name, 0);
    const room: RoomState = {
      id: roomId,
      players: [host],
      hostId: socketId,
      started: false,
      currentTurnSeat: 0,
      dealerSeat: 0,
      trumpSuit: null,
      trumpRank: "2",
      trumpBidComplete: false,
      trick: [],
      trickHistory: [],
      trickWinners: [],
      bottomCards: [],
      round: 1,
      roundSummary: ""
    };
    this.rooms.set(roomId, room);
    this.playerToRoom.set(socketId, roomId);
    return room;
  }

  public joinRoom(socketId: string, roomId: string, name: string): RoomState | null {
    // Leave old room first to avoid ghost players.
    this.leaveRoom(socketId);
    const room = this.rooms.get(roomId);
    if (!room || room.players.length >= MAX_PLAYERS || room.started) return null;
    const player = createPlayer(socketId, name, room.players.length);
    room.players.push(player);
    this.playerToRoom.set(socketId, roomId);
    return room;
  }

  public leaveRoom(socketId: string): void {
    const roomId = this.playerToRoom.get(socketId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;
    room.players = room.players.filter((p) => p.id !== socketId);
    this.playerToRoom.delete(socketId);
    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return;
    }
    room.players.forEach((p, index) => (p.seat = index));
    room.hostId = room.players[0].id;
    if (room.started && room.players.length < MAX_PLAYERS) {
      room.started = false;
      room.trumpSuit = null;
      room.calledBy = undefined;
      room.trumpBidComplete = false;
      room.eligibleTrumpCallerIds = [];
      room.trumpBidDeclinedIds = [];
      room.trick = [];
      room.roundSummary = "有玩家离开，当前对局已中止";
    }
    room.currentTurnSeat = Math.min(room.currentTurnSeat, room.players.length - 1);
    this.emitRoom(room);
  }

  public getRoomByPlayer(socketId: string): RoomState | null {
    const roomId = this.playerToRoom.get(socketId);
    if (!roomId) return null;
    return this.rooms.get(roomId) ?? null;
  }

  public startGame(roomId: string): RoomState | null {
    const room = this.rooms.get(roomId);
    if (!room || room.players.length !== MAX_PLAYERS) return null;
    const deck = createDeck();
    room.players.forEach((p) => {
      p.hand = [];
      p.score = 0;
    });
    room.bottomCards = deck.splice(deck.length - 8);
    while (deck.length) {
      for (const player of room.players) {
        if (!deck.length) break;
        const card = deck.pop() as Card;
        player.hand.push(card);
      }
    }
    room.players.forEach((p) => p.hand.sort((a, b) => a.value - b.value));
    room.started = true;
    room.trumpSuit = null;
    room.trumpRank = levelToTrumpRank(room.players[room.dealerSeat]?.level ?? 2);
    room.calledBy = undefined;
    room.trumpBidComplete = false;
    room.eligibleTrumpCallerIds = getEligibleTrumpCallerIds(room.players, room.trumpRank);
    room.trumpBidDeclinedIds = [];
    room.currentTurnSeat = room.dealerSeat;
    room.trick = [];
    room.trickHistory = [];
    room.trickWinners = [];
    room.lastTrickScore = undefined;
    room.lastTrickWinnerId = undefined;
    room.roundSummary = `第${room.round}局 · 级牌「${room.trumpRank}」· 从庄家起轮叫；有资格者可叫花色或「不叫」，资格玩家均不叫后庄家才可「无主」`;
    this.ensureTrumpBidTurn(room);
    this.emitRoom(room);
    return room;
  }

  /** 叫主阶段：轮到须表态者（有资格且未不叫）停；否则跳过无资格者 */
  private ensureTrumpBidTurn(room: RoomState): void {
    const eligible = room.eligibleTrumpCallerIds ?? [];
    const declined = room.trumpBidDeclinedIds ?? [];
    if (eligible.length === 0) return;
    if (eligible.every((id) => declined.includes(id))) return;
    for (let step = 0; step < 8; step++) {
      const p = room.players.find((x) => x.seat === room.currentTurnSeat);
      if (!p) return;
      const needAct = eligible.includes(p.id) && !declined.includes(p.id);
      if (needAct) return;
      room.currentTurnSeat = (room.currentTurnSeat + 1) % MAX_PLAYERS;
    }
  }

  public callTrump(socketId: string, suit: Suit): { ok: boolean; reason?: string } {
    const room = this.getRoomByPlayer(socketId);
    if (!room) return { ok: false, reason: "房间不存在" };
    if (!room.started) return { ok: false, reason: "对局未开始" };
    const player = room.players.find((p) => p.id === socketId);
    if (!player) return { ok: false, reason: "玩家不存在" };
    if (room.trumpBidComplete) return { ok: false, reason: "叫主阶段已结束" };
    if (player.seat !== room.currentTurnSeat) return { ok: false, reason: "未轮到你叫主" };
    if (!["S", "H", "C", "D"].includes(suit)) return { ok: false, reason: "主花色不合法" };
    const bidCheck = analyzeCallTrumpEligibility(player.hand, suit, room.trumpRank);
    if (!bidCheck.ok) return { ok: false, reason: bidCheck.reason ?? "叫主条件不足" };
    room.trumpSuit = suit;
    room.calledBy = socketId;
    room.trumpBidComplete = true;
    room.currentTurnSeat = room.dealerSeat;
    room.roundSummary = `${player.name} 已叫主：${suit}`;
    this.emitRoom(room);
    return { ok: true };
  }

  /** 叫主轮次：有资格者点「不叫」；无资格者点「过」推进座位 */
  public trumpBidPass(socketId: string): { ok: boolean; reason?: string } {
    const room = this.getRoomByPlayer(socketId);
    if (!room) return { ok: false, reason: "房间不存在" };
    if (!room.started) return { ok: false, reason: "对局未开始" };
    if (room.trumpBidComplete) return { ok: false, reason: "叫主阶段已结束" };
    const player = room.players.find((p) => p.id === socketId);
    if (!player) return { ok: false, reason: "玩家不存在" };
    if (player.seat !== room.currentTurnSeat) return { ok: false, reason: "未轮到你" };
    const eligible = room.eligibleTrumpCallerIds ?? [];
    if (!room.trumpBidDeclinedIds) room.trumpBidDeclinedIds = [];
    const declined = room.trumpBidDeclinedIds;
    if (eligible.includes(socketId)) {
      if (declined.includes(socketId)) return { ok: false, reason: "你已选择不叫" };
      declined.push(socketId);
    }
    room.currentTurnSeat = (room.currentTurnSeat + 1) % MAX_PLAYERS;
    this.ensureTrumpBidTurn(room);
    room.roundSummary = eligible.includes(socketId)
      ? `${player.name} 不叫，等待下家`
      : `${player.name} 过`;
    this.emitRoom(room);
    return { ok: true };
  }

  /** 无人叫花色主：无主局，仅本局级牌 + 大小王为主（trumpSuit 保持 null） */
  public confirmNoTrump(socketId: string): { ok: boolean; reason?: string } {
    const room = this.getRoomByPlayer(socketId);
    if (!room) return { ok: false, reason: "房间不存在" };
    if (!room.started) return { ok: false, reason: "对局未开始" };
    const player = room.players.find((p) => p.id === socketId);
    if (!player) return { ok: false, reason: "玩家不存在" };
    if (player.seat !== room.dealerSeat) return { ok: false, reason: "仅庄家可确认无主开局" };
    if (room.trumpBidComplete) return { ok: false, reason: "叫主阶段已结束" };
    const eligible = room.eligibleTrumpCallerIds ?? [];
    const declined = room.trumpBidDeclinedIds ?? [];
    const allDeclinedOrNone =
      eligible.length === 0 || eligible.every((id) => declined.includes(id));
    if (!allDeclinedOrNone) {
      return { ok: false, reason: "须等有资格叫主的玩家均不叫后，庄家才可无主开局" };
    }
    room.trumpSuit = null;
    room.calledBy = undefined;
    room.trumpBidComplete = true;
    room.currentTurnSeat = room.dealerSeat;
    room.roundSummary = `${player.name} 确认无主：本局仅级牌「${room.trumpRank}」与王为主`;
    this.emitRoom(room);
    return { ok: true };
  }

  public playCard(socketId: string, cardIds: string[]): { ok: boolean; reason?: string } {
    const room = this.getRoomByPlayer(socketId);
    if (!room || !room.started) return { ok: false, reason: "对局未开始" };
    if (!room.trumpBidComplete) return { ok: false, reason: "请先叫花色主或由庄家确认无主" };
    const player = room.players.find((p) => p.id === socketId);
    if (!player) return { ok: false, reason: "玩家不存在" };
    if (player.seat !== room.currentTurnSeat) return { ok: false, reason: "未到你出牌" };
    const normalizedCardIds = Array.from(new Set(cardIds.filter(Boolean)));
    if (!normalizedCardIds.length) return { ok: false, reason: "至少选择1张牌" };
    const cards = normalizedCardIds
      .map((id) => player.hand.find((c) => c.id === id) ?? null)
      .filter((c): c is Card => !!c);
    if (cards.length !== normalizedCardIds.length) return { ok: false, reason: "部分牌不存在" };

    const expectedCount = room.trick.length ? room.trick[0].cards.length : null;
    const validation = analyzePlayCardsInRoom(player, cards, room, expectedCount);
    if (!validation.ok) {
      const leadSuit = getLeadSuit(room);
      if (validation.reason) return { ok: false, reason: validation.reason };
      const leadText = leadSuit === "J" ? "主牌" : `${leadSuit}花色`;
      return { ok: false, reason: `必须优先跟首家${leadText}` };
    }
    const removedCards: Card[] = [];
    for (const cardId of normalizedCardIds) {
      const removed = removeCardFromHand(player, cardId);
      if (!removed) return { ok: false, reason: "出牌失败" };
      removedCards.push(removed);
    }
    room.trick.push({ playerId: socketId, cards: removedCards });
    room.roundSummary = `${player.name} 打出${describePlayType(removedCards)}`;
    if (room.trick.length < MAX_PLAYERS) {
      room.currentTurnSeat = (room.currentTurnSeat + 1) % MAX_PLAYERS;
      this.emitRoom(room);
      return { ok: true };
    }
    const winnerId = determineTrickWinner(room);
    const trickScore = calcTrickScore(room.trick.flatMap((t) => t.cards));
    const winner = room.players.find((p) => p.id === winnerId) as Player;
    winner.score += trickScore;
    room.lastTrickWinnerId = winnerId;
    room.lastTrickScore = trickScore;
    room.trickHistory.push([...room.trick]);
    room.trickWinners.push(winnerId);
    room.trick = [];
    room.currentTurnSeat = winner.seat;
    room.roundSummary = `${winner.name} 赢得本墩，获得 ${trickScore} 分`;

    const ended = room.players.every((p) => p.hand.length === 0);
    if (ended) {
      this.handleRoundEnd(room);
    }
    this.emitRoom(room);
    return { ok: true };
  }

  private handleRoundEnd(room: RoomState): void {
    const teamA = room.players.filter((p) => p.seat % 2 === room.dealerSeat % 2);
    const teamB = room.players.filter((p) => p.seat % 2 !== room.dealerSeat % 2);
    const scoreA = teamA.reduce((s, p) => s + p.score, 0);
    const scoreB = teamB.reduce((s, p) => s + p.score, 0);
    const challengersWin = scoreB >= 80;
    if (challengersWin) {
      teamB.forEach((p) => (p.level = Math.min(14, p.level + 1)));
      room.dealerSeat = (room.dealerSeat + 1) % MAX_PLAYERS;
    } else {
      teamA.forEach((p) => (p.level = Math.min(14, p.level + 1)));
    }
    room.round += 1;
    room.started = false;
    room.roundSummary = challengersWin
      ? `闲家胜利（${scoreB}分），下局换庄`
      : `庄家守庄成功（庄家队${scoreA}分）`;
  }

  public sanitizeRoom(room: RoomState, viewerId: string) {
    return {
      ...room,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        seat: p.seat,
        connected: p.connected,
        score: p.score,
        level: p.level,
        hand: p.id === viewerId ? p.hand : p.hand.map(() => ({ id: "hidden", suit: "S", rank: "?", value: 0 }))
      }))
    };
  }

  public emitRoom(room: RoomState): void {
    room.players.forEach((p) => {
      this.io.to(p.id).emit("room:update", this.sanitizeRoom(room, p.id));
    });
  }
}
