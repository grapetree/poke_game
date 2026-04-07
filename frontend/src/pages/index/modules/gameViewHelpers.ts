import { Ref } from "vue";
import { rankCodeMap, suitCodeMap, suitSymbol } from "./gameViewConstants";

export type ShowMessageOptions = { type?: "info" | "success" | "error"; duration?: number };

type MessageImpl = (title: string, options?: ShowMessageOptions) => void;
let messageImpl: MessageImpl | null = null;

/** 在页面 setup 中注册（与 wd-toast 同页的 useToast 绑定） */
export const registerMessageImpl = (fn: MessageImpl) => {
  messageImpl = fn;
};

export const playFx = (enabled: Ref<boolean>, src: string) => {
  if (!enabled.value || typeof window === "undefined") return;
  const a = new Audio(src);
  a.volume = 0.35;
  a.play().catch(() => {});
};

export const speakZh = (enabled: Ref<boolean>, text: string) => {
  if (!enabled.value || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "zh-CN";
  utter.rate = 1.02;
  utter.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
};

export const showMessage = (title: string, options?: ShowMessageOptions) => {
  if (messageImpl) {
    messageImpl(title, options);
    return;
  }
  const u = (globalThis as any).uni;
  if (u?.showToast) return u.showToast({ title, icon: "none" });
  if (typeof window !== "undefined") return window.alert(title);
  console.warn(title);
};

/** 将 /static/... 与 Vite BASE_URL 拼接；部署在子路径或 base 为 ./ 时 H5 仍能加载静态资源。小程序等端 BASE_URL 一般为 /，行为与原先一致。 */
export const staticAsset = (path: string) => {
  const base = import.meta.env.BASE_URL ?? "/";
  const clean = path.startsWith("/") ? path.slice(1) : path;
  if (base === "/") return `/${clean}`;
  const prefix = base.endsWith("/") ? base.slice(0, -1) : base;
  return `${prefix}/${clean}`;
};

export const avatarBySeat = (seat: number) => staticAsset(`/static/avatars/avatar-${(seat % 4) + 1}.png`);

export const cardImage = (c: any) => {
  if (c.suit === "J") return staticAsset(c.rank === "BJ" ? "/static/cards/X2.png" : "/static/cards/X1.png");
  return staticAsset(`/static/cards/${rankCodeMap[c.rank] || "A"}${suitCodeMap[c.suit] || "S"}.png`);
};

export const cardText = (c: any) => `${suitSymbol[c.suit] || c.suit}${c.rank}`;
