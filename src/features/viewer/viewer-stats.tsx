import { StatCard } from "@/components/common/stat-card";
import { formatPercent, formatR, formatRatio, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { profitFactor, winRate, type Tally, type ViewerMonthSummary } from "@/lib/viewer";

/** The net result as a tile reads it: dollars for an investor, R for a friend. */
function net(t: Tally, decimals: number): { text: string; tone: string | undefined } | null {
  if (t.trades === 0) return null;
  if (t.pnl !== null) {
    return {
      text: formatUsd(t.pnl, { showSign: true, decimals }),
      tone: toneText(t.pnl >= 0),
    };
  }
  if (t.rTrades === 0) return null;
  return { text: formatR(t.netR), tone: toneText(t.netR >= 0) };
}

/** Six KPI tiles for the month on screen (the same tiles as the journal's Calendar page). */
export function ViewerCalendarSummary({
  summary,
  label,
}: {
  summary: ViewerMonthSummary;
  /** "October 2026" */
  label: string;
}) {
  const { tally, tradingDays, winningDays, losingDays } = summary;
  const empty = tally.trades === 0;
  const result = net(tally, 2);
  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label={tally.pnl !== null ? "Net P&L this month" : "Net R this month"}
        value={result?.text ?? "—"}
        valueClassName={result?.tone}
        hint={label}
      />
      <StatCard label="Trading days" value={tradingDays} hint="Days with trades" />
      <StatCard
        label="Winning days"
        value={winningDays}
        valueClassName={winningDays > 0 ? "text-profit" : undefined}
        hint="Net positive days"
      />
      <StatCard
        label="Losing days"
        value={losingDays}
        valueClassName={losingDays > 0 ? "text-loss" : undefined}
        hint="Net negative days"
      />
      <StatCard
        label="Win rate"
        value={empty ? "—" : formatPercent(winRate(tally), 1)}
        hint={empty ? "No trades yet" : `${tally.wins} of ${tally.trades} trades`}
      />
      <StatCard label="Trades" value={tally.trades} hint="Opened this month" />
    </section>
  );
}

/** Five KPI tiles for the trades the filters show (the same tiles as the journal's Trades page). */
export function ViewerStatsStrip({
  stats,
  filtered = false,
}: {
  stats: Tally;
  /** True while search/filters are narrowing the list (changes the empty hints). */
  filtered?: boolean | undefined;
}) {
  const empty = stats.trades === 0;
  const none = filtered ? "No matching trades" : "No trades yet";
  const plural = stats.trades === 1 ? "trade" : "trades";
  const result = net(stats, 0);
  const factor = profitFactor(stats).value;

  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      <StatCard
        label={stats.pnl !== null ? "Net P&L" : "Net R"}
        value={result?.text ?? "—"}
        valueClassName={result?.tone}
        hint={empty ? none : `Across ${stats.trades} ${plural}`}
      />
      <StatCard
        label="Win Rate"
        value={empty ? "—" : formatPercent(winRate(stats), 1)}
        hint={empty ? none : `${stats.wins} of ${stats.trades} trades`}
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
        value={factor === null ? "—" : formatRatio(factor)}
        hint={stats.pnl !== null ? "Gross win ÷ gross loss" : "In R · gross win ÷ gross loss"}
      />
      <StatCard
        label="Total Trades"
        value={stats.trades}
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
