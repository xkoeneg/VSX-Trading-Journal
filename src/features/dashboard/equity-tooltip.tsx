import { formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { TradeEquityPoint } from "@/types/trading";

/** Hover card of the equity curve: when, which trade, what it made, and the equity after it. */
export function EquityTooltip({ point }: { point: TradeEquityPoint }) {
  return (
    <div className="min-w-40 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="text-muted-foreground">
        {point.fullDate}
        {point.tradeNumber !== null && ` · Trade #${point.tradeNumber}`}
      </p>
      {point.pnl !== null && (
        <p className="mt-1.5 flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Trade P&L</span>
          <span className={cn("num font-medium", toneText(point.pnl >= 0))}>
            {formatUsd(point.pnl, { showSign: true, decimals: 2 })}
          </span>
        </p>
      )}
      <p className="mt-1 flex items-center justify-between gap-4">
        <span className="text-muted-foreground">
          {point.pnl === null ? "Starting equity" : "Equity"}
        </span>
        <span className="num font-medium">{formatUsd(point.equity, { decimals: 2 })}</span>
      </p>
    </div>
  );
}
