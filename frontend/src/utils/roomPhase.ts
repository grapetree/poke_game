/** 叫主阶段是否已结束：叫了花色主，或已确认无主（兼容旧版仅 trumpSuit 字段） */
export function isTrumpBiddingDone(
  room: { trumpBidComplete?: boolean; trumpSuit?: string | null } | null | undefined
): boolean {
  if (!room) return false;
  if (room.trumpBidComplete === true) return true;
  if (room.trumpBidComplete === false) return false;
  return !!room.trumpSuit;
}
