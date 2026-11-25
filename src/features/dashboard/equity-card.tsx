import { useMemo, useState } from "react";
import { DeltaBadge } from "@/components/common/delta-badge";
import { SectionCard } from "@/components/common/section-card";
import { SegmentedControl } from "@/components/common/segmented-control";
import { EquityChart } from "@/features/dashboard/equity-chart";
import { formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { tradeEquityCurve } from "@/lib/trades";
import { cn } from "@/lib/utils";
import { useAccounts } from "@/providers/accounts-provider";
import { useVisibleTrades } from "@/providers/use-visible-trades";

type RangeKey = "20" | "50" | "All";

/** How many of the latest trades each range shows. */
const RANGE_TRADES: Record<RangeKey, number> = {
  "20": 20,
  "50": 50,
  All: Number.POSITIVE_INFINITY,
};
const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "20", label: "Last 20" },
  { value: "50", label: "Last 50" },
  { value: "All", label: "All" },
];

/**
 * Hero card: P&L, % change, range picker and the equity curve. One point per trade; the range is
 * the last 20 / 50 / all trades, so bursty or old journals always show a useful curve. Ranges that
 * would show every trade anyway are hidden (the picker disappears while there are 20 or fewer).
 */
export function EquityCard() {
  const { visibleAccounts } = useAccounts();
  const trades = useVisibleTrades();
  const [range, setRange] = useState<RangeKey>("All");

  const startingBalance = visibleAccounts.reduce((sum, a) => sum + a.startingBalance, 0);
  const options = RANGE_OPTIONS.filter(
    (o) => o.value === "All" || RANGE_TRADES[o.value] < trades.length,
  );
  // A range that is no longer offered (e.g. after switching account) falls back to All.
  const activeRange = options.some((o) => o.value === range) ? range : "All";
  const curve = useMemo(
    () => tradeEquityCurve(trades, startingBalance, RANGE_TRADES[activeRange]),
    [trades, startingBalance, activeRange],
  );
  const { points: data, pnl, pct } = curve;
  const tradeCount = Math.max(0, data.length - 1);

  const [only] = visibleAccounts.length === 1 ? visibleAccounts : [];
  const label = only ? `${only.name} Profit & Loss` : "Total Profit & Loss";
  const emptyText =
    visibleAccounts.length === 0
      ? "Add an account to see your equity curve."
      : "Log a trade to see your equity curve.";

  return (
    <SectionCard className="md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <div className="mt-1 flex items-baseline gap-3">
            <span className={cn("num text-4xl font-semibold md:text-5xl", toneText(pnl >= 0))}>
              {formatUsd(pnl, { showSign: true })}
            </span>
            <DeltaBadge value={pct} />
          </div>
          {curve.span && (
            <p className="mt-1 text-xs text-muted-foreground">
              {tradeCount} {tradeCount === 1 ? "trade" : "trades"} · {curve.span}
            </p>
          )}
        </div>
        {options.length > 1 && (
          <SegmentedControl options={options} value={activeRange} onChange={setRange} />
        )}
      </div>
      <div className="mt-6 h-64 md:h-72">
        {data.length === 0 ? (
          <div className="grid h-full place-content-center text-center text-sm text-muted-foreground">
            {emptyText}
          </div>
        ) : (
          <EquityChart data={data} base={startingBalance} target={only?.profitTarget ?? null} />
        )}
      </div>
    </SectionCard>
  );
}
