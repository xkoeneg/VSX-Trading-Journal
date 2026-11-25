import { TRADE_TIMEFRAMES, type TradeScreenshot, type TradeTimeframe } from "@/types/trading";

const order = (t: TradeTimeframe) => TRADE_TIMEFRAMES.indexOf(t);

/** Groups the screenshots by trade; inside a trade: timeframe order (Result first), then the order the user set. */
export function screenshotsByTrade(shots: TradeScreenshot[]): Map<string, TradeScreenshot[]> {
  const byTrade = new Map<string, TradeScreenshot[]>();
  for (const shot of shots) byTrade.set(shot.tradeId, [...(byTrade.get(shot.tradeId) ?? []), shot]);
  for (const list of byTrade.values())
    list.sort((a, b) => order(a.timeframe) - order(b.timeframe) || a.position - b.position);
  return byTrade;
}

/** The picture that stands for a trade (cards): its first Execution/Result shot, else its first shot. */
export const coverPath = (shots: TradeScreenshot[] | undefined): string | null =>
  (shots?.find((s) => s.timeframe === "result") ?? shots?.[0])?.path ?? null;
