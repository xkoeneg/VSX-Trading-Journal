import { ChevronRight } from "lucide-react";
import {
  DAY_STATUS_CLASS,
  DAY_STATUS_LABEL,
  longDate,
  tradeStatus,
} from "@/features/discipline/day-status";
import { formatTradeClock, formatUsd } from "@/lib/format";
import type { DayStatus } from "@/lib/discipline";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

const DOT: Record<DayStatus, string> = {
  clean: "bg-profit",
  broken: "bg-loss",
  pending: "bg-chart-3",
};

const TRADE_LABEL: Record<DayStatus, string> = {
  clean: "Followed",
  broken: "Rule broken",
  pending: "Pending review",
};

/** The pill in the popup's header: "100% followed", "2 rules broken" or "3 pending". */
function pillText(status: DayStatus, trades: Trade[]) {
  if (status === "clean") return DAY_STATUS_LABEL.clean;
  const count = trades.filter((t) => tradeStatus(t) === status).length;
  return status === "broken"
    ? `${count} ${count === 1 ? "rule" : "rules"} broken`
    : `${count} pending`;
}

/**
 * The small popup of a coloured day in the Discipline Calendar: the date, how the day went, and
 * every trade of that day (oldest first) with its own state dot, account and result. With
 * `onOpenTrade` each trade is clickable.
 */
export function DayTrades({
  day,
  status,
  trades,
  accountName,
  onOpenTrade,
}: {
  day: string;
  status: DayStatus;
  trades: Trade[];
  accountName?: ((accountId: string) => string) | undefined;
  /** Makes each trade a button that opens its review (the same modal as the Rule Adherence Log). */
  onOpenTrade?: ((trade: Trade) => void) | undefined;
}) {
  const total = trades.reduce((sum, t) => sum + t.pnl, 0);
  return (
    <div>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="font-semibold">{longDate(day)}</p>
          <p className="num mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span>
              {trades.length} {trades.length === 1 ? "trade" : "trades"}
            </span>
            <span aria-hidden>·</span>
            <span className={toneText(total >= 0)}>
              {formatUsd(total, { showSign: true, decimals: 2 })}
            </span>
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            DAY_STATUS_CLASS[status],
          )}
        >
          {pillText(status, trades)}
        </span>
      </div>
      <ul className="max-h-64 space-y-2 overflow-y-auto border-t p-3">
        {trades.map((t) => {
          const state = tradeStatus(t);
          const account = accountName?.(t.accountId) ?? "";
          const row = (
            <>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={cn("size-2 shrink-0 rounded-full", DOT[state])}>
                  <span className="sr-only">{TRADE_LABEL[state]}</span>
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5">
                    <span className="num text-xs text-muted-foreground">#{t.tradeNumber}</span>
                    <span className="truncate font-semibold">{t.symbol}</span>
                    {account !== "" && (
                      <span className="truncate text-xs text-muted-foreground">· {account}</span>
                    )}
                  </p>
                  <p className="num text-xs text-muted-foreground">
                    {formatTradeClock(t.openedAt)}
                  </p>
                </div>
              </div>
              <span className={cn("num shrink-0 text-sm font-medium", toneText(t.pnl >= 0))}>
                {formatUsd(t.pnl, { showSign: true, decimals: 2 })}
              </span>
              {onOpenTrade !== undefined && (
                <ChevronRight
                  aria-hidden
                  className="-ml-1.5 size-4 shrink-0 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              )}
            </>
          );
          const box = "surface-inset flex w-full items-center justify-between gap-3 px-3 py-2";
          return (
            <li key={t.id}>
              {onOpenTrade === undefined ? (
                <div className={box}>{row}</div>
              ) : (
                <button
                  type="button"
                  aria-label={`Open the review of ${t.symbol} #${t.tradeNumber}`}
                  onClick={() => onOpenTrade(t)}
                  className={cn(
                    box,
                    "group cursor-pointer text-left transition hover:border-primary/50 hover:bg-primary/10 focus-visible:border-primary/50 focus-visible:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none active:scale-[0.99]",
                  )}
                >
                  {row}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
