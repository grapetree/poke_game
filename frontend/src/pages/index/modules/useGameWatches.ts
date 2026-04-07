import { Ref, watch } from "vue";
import { useGameStore } from "../../../store/game";
import { isTrumpBiddingDone } from "../../../utils/roomPhase";
import { playFx, speakZh } from "./gameViewHelpers";

interface UseGameWatchesOptions {
  audioEnabled: Ref<boolean>;
  allyTeamScore: Ref<number>;
  enemyTeamScore: Ref<number>;
  roundReportText: Ref<string>;
  showRoundReport: Ref<boolean>;
  pushLiveEvent: (text: string) => void;
  soundWin: string;
  me: Ref<any>;
}

export const useGameWatches = (options: UseGameWatchesOptions) => {
  const store = useGameStore();
  const { audioEnabled, allyTeamScore, enemyTeamScore, roundReportText, showRoundReport, pushLiveEvent, soundWin, me } =
    options;

  watch(
    () => store.room?.roundSummary,
    (v) => {
      if (!v) return;
      speakZh(audioEnabled, String(v));
      pushLiveEvent(String(v));
      if (String(v).includes("胜利") || String(v).includes("守庄")) {
        const myLevel = me.value?.level ?? "-";
        roundReportText.value = `${String(v)} ｜ 我方${allyTeamScore.value}分，对方${enemyTeamScore.value}分 ｜ 我的等级 ${myLevel}`;
        showRoundReport.value = true;
      }
      if (String(v).includes("胜利") || String(v).includes("守庄")) playFx(audioEnabled, soundWin);
    }
  );

  watch(
    () => store.room?.currentTurnSeat,
    (seat) => {
      if (seat === undefined || !store.room?.started || !isTrumpBiddingDone(store.room)) return;
      if (seat === me.value?.seat) speakZh(audioEnabled, "轮到你出牌");
    }
  );

  watch(
    () => me.value?.hand?.map((c: any) => c.id).join(","),
    (ids) => {
      if (!store.selectedCardIds.length) return;
      const idSet = new Set((ids || "").split(",").filter(Boolean));
      store.selectedCardIds = store.selectedCardIds.filter((id) => idSet.has(id));
    }
  );

  watch(
    () => store.room?.currentTurnSeat,
    (seat, prevSeat) => {
      if (!store.room?.started || seat === undefined || seat === prevSeat) return;
      const player = store.room.players.find((p: any) => p.seat === seat);
      if (player) pushLiveEvent(`${player.name} 行动中`);
    }
  );

  watch(
    () => store.room?.lastTrickWinnerId,
    (winnerId, prevWinnerId) => {
      if (!winnerId || winnerId === prevWinnerId || !store.room) return;
      const winner = store.room.players.find((p: any) => p.id === winnerId);
      if (winner) pushLiveEvent(`${winner.name} 刚赢下一墩`);
    }
  );

  watch(
    () => store.connected,
    (connected, prevConnected) => {
      if (connected && prevConnected === false) pushLiveEvent("网络已恢复，实时同步中");
    }
  );
};
