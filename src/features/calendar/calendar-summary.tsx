import { StatCard } from "@/components/common/stat-card";
import { formatPercent, formatUsd } from "@/lib/format";
import type { MonthSummary } from "@/lib/calendar";
import { toneText } from "@/lib/tone";

/** Six KPI tiles for the month on screen. */
export function CalendarSummary({
  summary,
  label,
}: {
  summary: MonthSummary;
  /** "October 2026" */
  label: string;
}) {
  const empty = summary.total === 0;
  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Net P&L this month"
        value={empty ? "—" : formatUsd(summary.netPnl, { showSign: true, decimals: 2 })}
        valueClassName={empty ? undefined : toneText(summary.netPnl >= 0)}
        hint={label}
      />
      <StatCard label="Trading days" value={summary.tradingDays} hint="Days with trades" />
      <StatCard
        label="Winning days"
        value={summary.winningDays}
        valueClassName={summary.winningDays > 0 ? "text-profit" : undefined}
        hint="Net positive days"
      />
      <StatCard
        label="Losing days"
        value={summary.losingDays}
        valueClassName={summary.losingDays > 0 ? "text-loss" : undefined}
        hint="Net negative days"
      />
      <StatCard
        label="Win rate"
        value={empty ? "—" : formatPercent(summary.winRate, 1)}
        hint={empty ? "No trades yet" : `${summary.wins} of ${summary.total} trades`}
      />
      <StatCard label="Trades" value={summary.total} hint="Opened this month" />
    </section>
  );
}
