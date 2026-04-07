import { Ref } from "vue";
import { useGameStore } from "../../../store/game";
import { showMessage, playFx, speakZh } from "./gameViewHelpers";

export const useGameActions = (
  socket: any,
  name: Ref<string>,
  roomCode: Ref<string>,
  audioEnabled: Ref<boolean>,
  pendingCreateRoom: Ref<boolean>,
  pendingJoinRoom: Ref<boolean>,
  pendingStartGame: Ref<boolean>,
  pendingCallTrump: Ref<boolean>,
  pendingPlayCard: Ref<boolean>,
  pendingCopyRoom: Ref<boolean>,
  pendingLeaveRoom: Ref<boolean>,
  sound: { click: string; play: string; win: string }
) => {
  const store = useGameStore();

  const createRoom = () => {
    if (pendingCreateRoom.value || pendingJoinRoom.value) return;
    const nickname = name.value.trim();
    if (!nickname) return showMessage("请输入昵称", { type: "error" });
    name.value = nickname;
    playFx(audioEnabled, sound.click);
    pendingCreateRoom.value = true;
    socket.emit("room:create", { name: nickname }, (res: any) => {
      pendingCreateRoom.value = false;
      if (!res?.ok) return showMessage("建房失败", { type: "error" });
      speakZh(audioEnabled, "创建房间成功");
      store.roomId = res.roomId;
    });
  };

  const joinRoom = () => {
    if (pendingCreateRoom.value || pendingJoinRoom.value) return;
    const nickname = name.value.trim();
    const normalizedRoomId = roomCode.value.trim().toUpperCase();
    if (!nickname) return showMessage("请输入昵称", { type: "error" });
    if (!normalizedRoomId) return showMessage("请输入房间号", { type: "error" });
    name.value = nickname;
    roomCode.value = normalizedRoomId;
    playFx(audioEnabled, sound.click);
    pendingJoinRoom.value = true;
    socket.emit("room:join", { roomId: normalizedRoomId, name: nickname }, (res: any) => {
      pendingJoinRoom.value = false;
      if (!res?.ok) return showMessage(res?.reason || "加入失败", { type: "error" });
      speakZh(audioEnabled, "加入房间成功");
      store.roomId = res.roomId;
    });
  };

  const startGame = () => {
    if (pendingStartGame.value) return;
    playFx(audioEnabled, sound.click);
    pendingStartGame.value = true;
    socket.emit("game:start", {}, (res: any) => {
      pendingStartGame.value = false;
      if (!res?.ok) return showMessage(res?.reason || "开局失败", { type: "error" });
      speakZh(audioEnabled, "对局开始");
    });
  };

  const suitCallZh: Record<string, string> = { S: "黑桃", H: "红桃", C: "梅花", D: "方块" };

  const callTrump = (suit: string) => {
    if (pendingCallTrump.value) return;
    playFx(audioEnabled, sound.click);
    pendingCallTrump.value = true;
    socket.emit("game:callTrump", { suit }, (res: any) => {
      pendingCallTrump.value = false;
      if (!res?.ok) return showMessage(res?.reason || "叫主失败", { type: "error" });
      speakZh(audioEnabled, `叫${suitCallZh[suit] ?? suit}主`);
    });
  };

  const confirmNoTrump = () => {
    if (pendingCallTrump.value) return;
    playFx(audioEnabled, sound.click);
    pendingCallTrump.value = true;
    socket.emit("game:confirmNoTrump", {}, (res: any) => {
      pendingCallTrump.value = false;
      if (!res?.ok) return showMessage(res?.reason || "操作失败", { type: "error" });
      speakZh(audioEnabled, "无主开局");
    });
  };

  const trumpBidPass = () => {
    if (pendingCallTrump.value) return;
    playFx(audioEnabled, sound.click);
    pendingCallTrump.value = true;
    socket.emit("game:trumpBidPass", {}, (res: any) => {
      pendingCallTrump.value = false;
      if (!res?.ok) return showMessage(res?.reason || "操作失败", { type: "error" });
    });
  };

  const playSelected = () => {
    if (!store.selectedCardIds.length || pendingPlayCard.value) return;
    pendingPlayCard.value = true;
    socket.emit("game:play", { cardIds: store.selectedCardIds }, (res: any) => {
      pendingPlayCard.value = false;
      if (!res?.ok) return showMessage(res?.reason || "出牌失败", { type: "error" });
      playFx(audioEnabled, sound.play);
      store.selectedCardIds = [];
    });
  };

  const copyRoomCode = async () => {
    const roomId = store.room?.id;
    if (!roomId || pendingCopyRoom.value) return;
    pendingCopyRoom.value = true;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(roomId);
        showMessage("房号已复制", { type: "success" });
      } else {
        showMessage(`房号：${roomId}`);
      }
    } catch {
      showMessage(`房号：${roomId}`);
    } finally {
      pendingCopyRoom.value = false;
    }
  };

  const leaveRoom = () => {
    if (!store.room || pendingLeaveRoom.value) return;
    pendingLeaveRoom.value = true;
    socket.emit("room:leave", {}, () => {
      pendingLeaveRoom.value = false;
      store.room = null;
      store.roomId = "";
      store.selectedCardIds = [];
      showMessage("已退出房间", { type: "success" });
    });
  };

  return { createRoom, joinRoom, startGame, callTrump, confirmNoTrump, trumpBidPass, playSelected, copyRoomCode, leaveRoom };
};
