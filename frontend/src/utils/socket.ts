import { io, Socket } from "socket.io-client";
import { useGameStore } from "../store/game";

let socket: Socket | null = null;

export const getSocket = () => {
  if (socket) return socket;
  const base = (import.meta as any).env?.VITE_SERVER_URL || "http://localhost:3001";
  socket = io(base, { transports: ["websocket"] });
  return socket;
};

export const setupSocket = () => {
  const s = getSocket();
  const store = useGameStore();

  s.off("connect");
  s.on("connect", () => {
    store.playerId = s.id ?? "";
    store.connected = true;
    store.setStatus("连接成功");
  });
  s.off("disconnect");
  s.on("disconnect", () => {
    store.connected = false;
    store.setStatus("连接断开，正在尝试重连");
  });
  s.off("connect_error");
  s.on("connect_error", () => {
    store.connected = false;
    store.setStatus("无法连接后端，请先启动 backend 服务");
  });
  s.off("room:update");
  s.on("room:update", (room) => {
    store.room = room;
  });
  return s;
};
