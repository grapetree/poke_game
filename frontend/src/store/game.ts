import { defineStore } from "pinia";
import { isTrumpBiddingDone } from "../utils/roomPhase";

export interface UICard {
  id: string;
  suit: string;
  rank: string;
}

export const useGameStore = defineStore("game", {
  state: () => ({
    playerId: "",
    roomId: "",
    playerName: "",
    connected: false,
    room: null as any,
    status: "未连接",
    selectedCardIds: [] as string[]
  }),
  getters: {
    me(state) {
      if (!state.room) return null;
      return state.room.players.find((p: any) => p.id === state.playerId) ?? null;
    },
    canStart(state) {
      return state.room && state.room.players.length === 4 && state.room.hostId === state.playerId;
    },
    currentTurnPlayer(state) {
      if (!state.room) return null;
      return state.room.players.find((p: any) => p.seat === state.room.currentTurnSeat) ?? null;
    },
    trumpText(state) {
      const r = state.room;
      if (!r) return "未定";
      if (!isTrumpBiddingDone(r)) return "未定";
      if (!r.trumpSuit) return "无主（级牌+王）";
      const map: Record<string, string> = { S: "黑桃", H: "红桃", C: "梅花", D: "方块" };
      return map[r.trumpSuit] || r.trumpSuit;
    }
  },
  actions: {
    setStatus(msg: string) {
      this.status = msg;
    }
  }
});
