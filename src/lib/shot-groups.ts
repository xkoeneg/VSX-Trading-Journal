import { TRADE_TIMEFRAMES, type TradeScreenshot, type TradeTimeframe } from "@/types/trading";

export interface ShotGroup {
  timeframe: TradeTimeframe;
  shots: TradeScreenshot[];
}

/** A trade's pictures grouped by timeframe (Execution/Result first), each group in picture order. */
export function groupShots(shots: TradeScreenshot[]): ShotGroup[] {
  return TRADE_TIMEFRAMES.map((timeframe) => ({
    timeframe,
    shots: shots.filter((s) => s.timeframe === timeframe).sort((a, b) => a.position - b.position),
  })).filter((g) => g.shots.length > 0);
}
