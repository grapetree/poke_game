import cors from "cors";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { RoomManager } from "./roomManager";
import { Suit } from "./types";

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*"
  }
});

const manager = new RoomManager(io);

app.get("/health", (_, res) => {
  res.json({ ok: true, service: "tractor-backend" });
});

io.on("connection", (socket) => {
  socket.on("room:create", ({ name }, cb) => {
    const room = manager.createRoom(socket.id, name || "");
    socket.join(room.id);
    manager.emitRoom(room);
    cb?.({ ok: true, roomId: room.id });
  });

  socket.on("room:join", ({ roomId, name }, cb) => {
    const room = manager.joinRoom(socket.id, String(roomId || "").toUpperCase(), name || "");
    if (!room) return cb?.({ ok: false, reason: "加入失败，可能房间不存在/已开局/已满员" });
    socket.join(room.id);
    manager.emitRoom(room);
    cb?.({ ok: true, roomId: room.id });
  });

  socket.on("room:leave", (_, cb) => {
    manager.leaveRoom(socket.id);
    cb?.({ ok: true });
  });

  socket.on("game:start", (_, cb) => {
    const room = manager.getRoomByPlayer(socket.id);
    if (!room) return cb?.({ ok: false, reason: "未在房间中" });
    if (room.hostId !== socket.id) return cb?.({ ok: false, reason: "仅房主可开始" });
    const started = manager.startGame(room.id);
    cb?.(started ? { ok: true } : { ok: false, reason: "需要4名玩家才能开始" });
  });

  socket.on("game:callTrump", ({ suit }, cb) => {
    const result = manager.callTrump(socket.id, suit as Suit);
    cb?.(result);
  });

  socket.on("game:confirmNoTrump", (_, cb) => {
    const result = manager.confirmNoTrump(socket.id);
    cb?.(result);
  });

  socket.on("game:trumpBidPass", (_, cb) => {
    const result = manager.trumpBidPass(socket.id);
    cb?.(result);
  });

  socket.on("game:play", ({ cardId, cardIds }, cb) => {
    const ids = Array.isArray(cardIds)
      ? cardIds
      : (cardId ? [cardId] : []);
    const result = manager.playCard(socket.id, ids);
    cb?.(result);
  });

  socket.on("disconnect", () => {
    manager.leaveRoom(socket.id);
  });
});

const port = Number(process.env.PORT || 3001);
httpServer.listen(port, () => {
  console.log(`tractor backend running at http://localhost:${port}`);
});
