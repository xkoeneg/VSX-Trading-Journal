import type { Trade } from "@/types/trading";

/** Which end of the trade list comes first. */
export type TradeOrder = "newest" | "oldest";

export const TRADE_ORDERS: readonly { value: TradeOrder; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

/** The trades by their open time, newest or oldest first. Trades at the same time keep their order. */
export function sortTrades(trades: Trade[], order: TradeOrder): Trade[] {
  const newestFirst = [...trades].sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt));
  return order === "newest" ? newestFirst : newestFirst.reverse();
}
