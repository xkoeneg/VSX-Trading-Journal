import { drawdownBarClass, formatResetHour, type DailyLoss } from "@/lib/account";
import { formatPercent, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * "Daily loss used" bar: the loss of the latest trading day that has trades (by the trades' own dates,
 * not today's date) against the daily limit. `daily` comes from dailyLoss().
 */
export function DailyLossBar({ daily }: { daily: DailyLoss }) {
  const { usage, limit, latestDay, latestLoss, resetHour, liquidated, liquidatedOn } = daily;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Daily loss used{latestDay && ` · ${latestDay}`}</span>
        <span className="num">{formatPercent(usage, 1)}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", drawdownBarClass(usage))}
          style={{ width: `${usage}%` }}
        />
      </div>
      <p className="num mt-1.5 text-[11px] text-muted-foreground">
        Limit {formatUsd(limit, { decimals: 2 })}
        {latestDay && ` · Loss ${formatUsd(latestLoss, { decimals: 2 })}`} · Resets{" "}
        {formatResetHour(resetHour)} PH
        {liquidated && <span className="text-loss"> · Liquidated {liquidatedOn}</span>}
      </p>
    </div>
  );
}
