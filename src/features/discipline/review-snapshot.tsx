import { HeroChart, TimeframeCharts } from "@/features/trades/trade-preview-charts";
import { PnlBanner, StatTiles, TimeRow } from "@/features/trades/trade-preview-stats";
import { filledChartNotes } from "@/lib/chart-notes";
import { groupShots } from "@/lib/shot-groups";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import type { Trade } from "@/types/trading";

/**
 * The trade as it was, so a review is written with the trade in front of you: the main chart (and
 * the other timeframes under it), the P&L, when it started and ended, and the numbers (four to a row, so it all fits without
 * scrolling; the chart takes the height that is left). It uses the
 * same pieces as the Trade History preview; the full journal of the trade is one button away.
 */
export function ReviewSnapshot({ t }: { t: Trade }) {
  const groups = groupShots(useTradeScreenshots().byTrade.get(t.id) ?? []);
  const hero = groups.find((g) => g.timeframe === "result") ?? groups[0];
  const others = groups.filter((g) => g !== hero);
  const looseNotes = filledChartNotes(t.chartNotes).filter(
    (n) => !groups.some((g) => g.timeframe === n.timeframe),
  );
  return (
    <div className="@container flex flex-1 flex-col gap-3">
      <HeroChart trade={t} group={hero} fill />
      <TimeframeCharts trade={t} groups={others} looseNotes={looseNotes} />
      <PnlBanner t={t} />
      <TimeRow t={t} />
      <StatTiles t={t} className="grid-cols-4" />
    </div>
  );
}
