import { StatCard } from "@/components/common/stat-card";
import { formatPercent, formatRatio, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import type { TradeStats } from "@/lib/trades";

/** Five KPI tiles for the trades the account filter and the toolbar filters show. */
export function TradeStatsStrip({
  stats,
  filtered = false,
}: {
  stats: TradeStats;
  /** True while search/filters are narrowing the list (changes the empty hints). */
  filtered?: boolean | undefined;
}) {
  const empty = stats.total === 0;
  const none = filtered ? "No matching trades" : "No trades yet";
  const plural = stats.total === 1 ? "trade" : "trades";

  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      <StatCard
        label="Net P&L"
        value={empty ? "—" : formatUsd(stats.netPnl, { showSign: true })}
        valueClassName={empty ? undefined : toneText(stats.netPnl >= 0)}
        hint={empty ? none : `Across ${stats.total} ${plural}`}
      />
      <StatCard
        label="Win Rate"
        value={empty ? "—" : formatPercent(stats.winRate, 1)}
        hint={empty ? none : `${stats.wins} of ${stats.total} trades`}
      />
      <StatCard
        label="Win / Loss / BE"
        value={
          <>
            <span className="text-profit">{stats.wins}W</span>{" "}
            <span className="text-muted-foreground">·</span>{" "}
            <span className="text-loss">{stats.losses}L</span>{" "}
            <span className="text-muted-foreground">· {stats.breakevens}BE</span>
          </>
        }
        hint="Wins · losses · break-even"
      />
      <StatCard
        label="Profit Factor"
        value={stats.profitFactor === null ? "—" : formatRatio(stats.profitFactor)}
        hint="Gross win ÷ gross loss"
      />
      <StatCard
        label="Total Trades"
        value={stats.total}
        hint={
          empty
            ? filtered
              ? none
              : "Nothing logged yet"
            : filtered
              ? "Matching filters"
              : "Logged trades"
        }
        className="col-span-2 lg:col-span-1"
      />
    </section>
  );
}
