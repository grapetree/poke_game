export const trumpOptions = ["S", "H", "C", "D"];

export const sound = {
  click: "/static/audio/click.wav",
  play: "/static/audio/play.wav",
  win: "/static/audio/win.wav"
};

export const rankCodeMap: Record<string, string> = {
  A: "A",
  K: "K",
  Q: "Q",
  J: "J",
  "10": "0",
  "9": "9",
  "8": "8",
  "7": "7",
  "6": "6",
  "5": "5",
  "4": "4",
  "3": "3",
  "2": "2"
};

export const suitCodeMap: Record<string, string> = { S: "S", H: "H", D: "D", C: "C" };
export const suitSymbol: Record<string, string> = { S: "♠", H: "♥", C: "♣", D: "♦", J: "王" };
export const posLabel: Record<string, string> = { self: "我方", left: "左侧", top: "对家", right: "右侧" };
