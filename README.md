# 升级扑克 · 多人联机

基于 **uni-app（Vue 3）** 与 **Node.js + Socket.IO** 的「升级 / 拖拉机」风格四人扑克联机项目：前端支持 **H5** 与 **微信小程序**，后端负责房间、叫主与出牌校验，状态通过 WebSocket 实时同步。

---

## 功能概览

- **房间**：创建房间（短码）、加入房间、离开房间；房主开始游戏（需满 4 人）。
- **发牌与叫主**：双副牌、8 张底牌；具备资格者（持大王 + 某花色本局「级牌」对子）可叫花色主；资格玩家均可「不叫」后，**庄家**可确认「无主」开局。
- **出牌**：跟牌规则与牌型校验由服务端统一判定；每墩计分，手牌打完一局结算（闲家 ≥80 分胜等逻辑见下文）。
- **视角隔离**：`room:update` 按玩家推送，仅本人可见完整手牌，他人手牌为占位。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3、uni-app 3、Vite 5、TypeScript、Pinia、**wot-design-uni**、**socket.io-client** |
| 后端 | Node.js、Express 5、**socket.io**、TypeScript、nanoid、cors |

---

## 仓库结构

```
game/
├── backend/                 # 联机服务端
│   ├── src/
│   │   ├── server.ts      # HTTP + Socket.IO 入口与事件绑定
│   │   ├── roomManager.ts # 房间、开局、叫主、出牌、结算
│   │   ├── game.ts        # 牌组、牌型、跟牌、比大小、得分等规则
│   │   └── types.ts       # Card / Player / RoomState 等类型
│   ├── package.json
│   └── tsconfig.json
└── frontend/                # uni-app 客户端（tractor-frontend）
    ├── src/
    │   ├── pages/index/   # 主界面与游戏逻辑组合
    │   ├── components/game/
    │   ├── store/game.ts  # Pinia 房间与连接状态
    │   └── utils/socket.ts
    ├── package.json
    ├── vite.config.ts
    └── src/pages.json、manifest.json
```

---

## 环境要求

- **Node.js**：建议 **18+**（与当前依赖兼容即可）。
- **包管理器**：npm（或兼容命令的 pnpm / yarn）。

---

## 快速开始

### 1. 启动后端

```bash
cd backend
npm install
npm run dev
```

默认监听 **`http://localhost:3001`**。开发时使用 `ts-node-dev` 热重载。

- **生产构建与运行**：

```bash
npm run build
npm start
```

- **端口**：通过环境变量 `PORT` 覆盖，例如（PowerShell）：

```powershell
$env:PORT=4000; npm run dev
```

### 2. 启动前端（H5）

另开终端：

```bash
cd frontend
npm install
npm run dev:h5
```

按控制台提示在浏览器打开本地地址（通常为 Vite 开发服务器端口）。前端默认连接 **`http://localhost:3001`**；若后端地址不同，请配置环境变量（见下节）。

### 3. 微信小程序（可选）

```bash
cd frontend
npm run dev:mp-weixin
```

使用微信开发者工具导入 `frontend/dist/dev/mp-weixin`（或构建输出目录，以实际 CLI 提示为准）。小程序需配置合法域名与 **WSS**，且 `VITE_SERVER_URL` 须指向可访问的后端地址。

---

## 配置说明

### 后端 CORS

`server.ts` 中 Socket.IO 的 `cors.origin` 为 `"*"`，便于本地与局域网调试。生产环境建议改为明确的前端来源域名。

### 前端 `VITE_SERVER_URL`

连接地址在 `frontend/src/utils/socket.ts` 中读取：

- 优先使用环境变量 **`VITE_SERVER_URL`**（Vite 约定，需在 `frontend` 目录下通过 `.env`、`.env.development` 等提供）。
- 未设置时默认为 **`http://localhost:3001`**。
- 客户端强制使用 **`websocket`** 传输（`transports: ["websocket"]`），部署时请确保反向代理支持 WebSocket 升级。

示例 `.env.development`（自行在 `frontend` 下创建）：

```env
VITE_SERVER_URL=http://192.168.1.100:3001
```

---

## HTTP 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查，返回 `ok` 与 `service: "tractor-backend"` |

---

## Socket.IO 事件约定

### 客户端 → 服务端（emit）

| 事件名 | 载荷（示例） | 说明 |
|--------|----------------|------|
| `room:create` | `{ name }` | 创建房间；回调 `cb({ ok, roomId? })` |
| `room:join` | `{ roomId, name }` | `roomId` 会转大写；失败时 `reason` 提示 |
| `room:leave` | — | 离开当前房间 |
| `game:start` | — | 仅房主；需 4 人 |
| `game:callTrump` | `{ suit }` | `suit`: `S`/`H`/`C`/`D`（黑桃/红桃/梅花/方块） |
| `game:trumpBidPass` | — | 叫主轮中「不叫」或「过」 |
| `game:confirmNoTrump` | — | 仅庄家，且资格玩家均已不叫（或无人有资格）时确认无主 |
| `game:play` | `{ cardIds }` 或 `{ cardId }` | 出牌；可多张 |

### 服务端 → 客户端（on）

| 事件名 | 载荷 | 说明 |
|--------|------|------|
| `room:update` | `RoomState`（经 `sanitizeRoom`） | 每位玩家独立推送，手牌对他人隐藏 |

断开连接时，服务端会将玩家移出房间；若开局后人数不足 4 人，对局会中止并重置相关状态。

---

## 游戏规则摘要（与当前实现一致）

以下为代码中体现的核心逻辑，便于联调对照；完整细节以 `backend/src/game.ts`、`roomManager.ts` 为准。

- **人数**：固定 **4** 人；座位 **0～3**，**庄家**由 `dealerSeat` 表示。
- **牌组**：两副牌 + 大小王；每人发牌后剩 **8** 张底牌（`bottomCards`）。
- **级牌**：`trumpRank` 由庄家等级映射（2～A 对应等级 2～14）。
- **叫主**：须同时有 **大王** 与所选花色的 **本局级牌对子**；无主时主牌为 **级牌 + 王**（无主花色）。
- **出牌**：必须满足首家领出花色/主牌跟牌等校验；墩内 4 家出齐后比大小，计分并决定下一墩领出者。
- **一局结束**：手牌出完后，按**庄家方 / 闲家方**（座位奇偶与庄家同队/异队）汇总得分；**闲家总分 ≥ 80** 则闲家胜并升级、换庄，否则庄家方升级。

---

## 开发脚本速查

### backend

| 命令 | 作用 |
|------|------|
| `npm run dev` | 开发模式运行 `src/server.ts` |
| `npm run build` | `tsc` 编译到 `dist/` |
| `npm start` | 运行 `node dist/server.js` |

### frontend

| 命令 | 作用 |
|------|------|
| `npm run dev:h5` | H5 开发 |
| `npm run build:h5` | H5 生产构建 |
| `npm run dev:mp-weixin` | 微信小程序开发构建 |
| `npm run build:mp-weixin` | 微信小程序生产构建 |

---

## 部署提示

1. 先部署后端，保证进程监听端口且防火墙/安全组放行。
2. 前端构建时注入正确的 **`VITE_SERVER_URL`**（生产环境应为 **https/wss** 同源策略下的合法地址）。
3. Nginx 等反向代理需配置 **`Upgrade` / `Connection`** 头以支持 WebSocket。
4. 微信小程序需在公众平台配置 **socket 合法域名**，且后端证书有效。

---

## 许可证

各子项目以各自 `package.json` 中的 `license` 字段为准（后端当前为 `ISC`）；若对外分发请自行补充版权声明与依赖许可。

---

如有文档与代码不一致之处，以仓库内实现为准；欢迎随功能迭代更新本说明。
