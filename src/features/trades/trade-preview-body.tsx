import { HeroChart, TimeframeCharts } from "@/features/trades/trade-preview-charts";
import { TradeChips, TradeReflection } from "@/features/trades/trade-preview-notes";
import { PnlBanner, RulesBadge, StatTiles, TimeRow } from "@/features/trades/trade-preview-stats";
import { filledChartNotes } from "@/lib/chart-notes";
import { groupShots } from "@/lib/shot-groups";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import type { Trade } from "@/types/trading";

/**
 * Everything about one trade, laid out to fit whatever width the preview has (centered or side):
 * the main chart with a sideways row of the other timeframes right under it, then the numbers and the journal.
 */
export function TradePreviewBody({ t }: { t: Trade }) {
  const groups = groupShots(useTradeScreenshots().byTrade.get(t.id) ?? []);
  const hero = groups.find((g) => g.timeframe === "result") ?? groups[0];
  const others = groups.filter((g) => g !== hero);
  const looseNotes = filledChartNotes(t.chartNotes).filter(
    (n) => !groups.some((g) => g.timeframe === n.timeframe),
  );
  return (
    <div className="@container space-y-4 p-5">
      <HeroChart trade={t} group={hero} />
      <TimeframeCharts trade={t} groups={others} looseNotes={looseNotes} />
      <PnlBanner t={t} />
      <TimeRow t={t} />
      <StatTiles t={t} />
      <div>
        <RulesBadge t={t} />
      </div>
      <TradeChips t={t} />
      <TradeReflection t={t} />
    </div>
  );
}
