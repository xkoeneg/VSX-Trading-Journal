import { drawdownBarClass } from "@/lib/account";
import { formatPercent, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Drawdown used" bar + liquidation level. `usage` is 0–100 (see drawdownUsage()). */
export function DrawdownBar({
  usage,
  liquidationLevel,
  trail = null,
}: {
  usage: number;
  liquidationLevel: number;
  /** Trailing accounts: still rising, or locked at the starting balance. */
  trail?: "trailing" | "locked" | null | undefined;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Drawdown used</span>
        <span className="num">{formatPercent(usage, 1)}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", drawdownBarClass(usage))}
          style={{ width: `${usage}%` }}
        />
      </div>
      <p className="num mt-1.5 text-[11px] text-muted-foreground">
        Liquidation {formatUsd(liquidationLevel, { decimals: 2 })}
        {trail === "trailing" && " · trailing"}
        {trail === "locked" && " · locked"}
      </p>
    </div>
  );
}
