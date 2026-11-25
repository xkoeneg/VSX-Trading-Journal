import { useState, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatTradeDate, formatUsd, formatUsdCompact } from "@/lib/format";
import type { CalendarCell, CalendarWeek } from "@/lib/calendar";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";

/**
 * Money that fits a narrow cell: short ("+$1.2K") below `xl`; on wide screens the full amount with
 * cents, which shrinks to fit the cell when it is very long (never below 0.625rem), so a six- or
 * seven-figure day is still shown in full.
 */
function Amount({ value, className }: { value: number; className?: string | undefined }) {
  const full = formatUsd(value, { showSign: true, decimals: 2 });
  return (
    <div className="@container flex h-4 w-full min-w-0 items-center sm:h-5">
      <span
        className={cn(
          "num block min-w-0 flex-1 truncate font-medium",
          toneText(value >= 0),
          className,
        )}
      >
        <span className="xl:hidden">{formatUsdCompact(value, { showSign: true })}</span>
        <span
          className="hidden xl:inline"
          style={{ fontSize: `max(0.625rem, min(0.875rem, calc(100cqw / ${full.length * 0.66})))` }}
        >
          {full}
        </span>
      </span>
    </div>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? "trade" : "trades"}`;

/** Phones only: a cell's short amount ("+$1.2K") can hide digits, so a tap shows the whole one. */
const isPhone = () =>
  typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)").matches === true;

/**
 * A cell that has money in it. On a phone a tap opens a small window with the full amount; on
 * bigger screens a tap does nothing (the full amount is already in the cell or its tooltip).
 */
function TapForFullAmount({
  heading,
  pnl,
  trades,
  className,
  tooltip,
  children,
}: {
  heading: string;
  pnl: number;
  trades: number;
  className: string;
  tooltip?: string | undefined;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next && isPhone())}>
      <PopoverTrigger asChild>
        <button type="button" title={tooltip} className={cn(className, "w-full sm:cursor-default")}>
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto space-y-0.5 px-3 py-2 text-center" sideOffset={6}>
        <p className="text-xs text-muted-foreground">{heading}</p>
        <p className={cn("num text-base font-semibold", toneText(pnl >= 0))}>
          {formatUsd(pnl, { showSign: true, decimals: 2 })}
        </p>
        <p className="text-xs text-muted-foreground">{plural(trades)}</p>
      </PopoverContent>
    </Popover>
  );
}

/** One day of the month: green / red fill when it has trades, a quiet inset cell when it has none. */
export function CalendarDayCell({ cell, isToday }: { cell: CalendarCell; isToday: boolean }) {
  if (cell.day === null) return <div aria-hidden />;
  const { result } = cell;
  const decided = result !== null && result.pnl !== 0;

  const className = cn(
    "flex min-h-14 min-w-0 flex-col justify-between rounded-lg p-1.5 text-left sm:min-h-20 sm:p-2.5",
    decided
      ? result.pnl > 0
        ? "border border-profit/20 bg-profit/10"
        : "border border-loss/20 bg-loss/10"
      : "surface-inset",
    isToday && "ring-1 ring-primary",
  );
  const body = (
    <>
      <div className="flex items-center justify-between gap-1">
        <span
          className={cn(
            "text-xs",
            isToday ? "font-semibold text-foreground" : "text-muted-foreground",
          )}
        >
          {cell.dayOfMonth}
        </span>
        {result && (
          <span className="hidden truncate text-xs text-muted-foreground xl:inline">
            {plural(result.trades)}
          </span>
        )}
      </div>
      {result ? (
        <Amount value={result.pnl} className="text-xs sm:text-sm" />
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      )}
    </>
  );

  if (!result) {
    return (
      <div title={cell.day} className={className}>
        {body}
      </div>
    );
  }
  return (
    <TapForFullAmount
      heading={formatTradeDate(`${cell.day}T12:00:00`)}
      pnl={result.pnl}
      trades={result.trades}
      className={className}
      tooltip={`${cell.day}: ${formatUsd(result.pnl, { showSign: true, decimals: 2 })} · ${plural(result.trades)}`}
    >
      {body}
    </TapForFullAmount>
  );
}

/** The last column: the week's total. */
export function CalendarWeekCell({ week }: { week: CalendarWeek }) {
  const className =
    "surface-inset flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 p-1.5 sm:min-h-20 sm:p-2.5";
  if (week.trades === 0) {
    return (
      <div className={className}>
        <span className="text-xs text-muted-foreground">—</span>
      </div>
    );
  }
  return (
    <TapForFullAmount
      heading="Week total"
      pnl={week.pnl}
      trades={week.trades}
      className={className}
    >
      <Amount value={week.pnl} className="text-center text-xs sm:text-sm" />
      <span className="hidden text-xs text-muted-foreground sm:inline">{plural(week.trades)}</span>
    </TapForFullAmount>
  );
}
