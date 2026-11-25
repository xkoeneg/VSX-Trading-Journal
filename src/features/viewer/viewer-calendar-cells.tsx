import { useState, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatTradeDate, formatUsd, formatUsdCompact } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  tallyLabel,
  tallyTone,
  type DayTone,
  type Tally,
  type ViewerCell,
  type ViewerWeek,
} from "@/lib/viewer";

const TONE_TEXT: Record<DayTone, string> = {
  profit: "text-profit",
  loss: "text-loss",
  flat: "text-muted-foreground",
};

const plural = (n: number) => `${n} ${n === 1 ? "trade" : "trades"}`;

/** Phones only: a cell's short amount ("+$1.2K") can hide digits, so a tap shows the whole one. */
const isPhone = () =>
  typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)").matches === true;

/** The whole amount of a day or week: dollars with cents for an investor, the R for a friend. */
function fullText(t: Tally): string {
  return t.pnl !== null ? formatUsd(t.pnl, { showSign: true, decimals: 2 }) : tallyLabel(t).main;
}

/**
 * Money that fits a narrow cell, like the journal's own calendar: short ("+$1.2K") below `xl`, the
 * full amount on wide screens (it shrinks to fit, never below 0.625rem). A friend gets the R.
 */
function Amount({ tally, className }: { tally: Tally; className?: string | undefined }) {
  const tone = TONE_TEXT[tallyTone(tally)];
  if (tally.pnl === null) {
    return (
      <div className="flex h-4 w-full min-w-0 items-center sm:h-5">
        <span className={cn("num block min-w-0 flex-1 truncate font-medium", tone, className)}>
          {tallyLabel(tally).main}
        </span>
      </div>
    );
  }
  const full = formatUsd(tally.pnl, { showSign: true, decimals: 2 });
  return (
    <div className="@container flex h-4 w-full min-w-0 items-center sm:h-5">
      <span className={cn("num block min-w-0 flex-1 truncate font-medium", tone, className)}>
        <span className="xl:hidden">{formatUsdCompact(tally.pnl, { showSign: true })}</span>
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

/** A cell that has trades in it. On a phone a tap opens a small window with the full amount. */
function TapForFullAmount({
  heading,
  tally,
  className,
  tooltip,
  children,
}: {
  heading: string;
  tally: Tally;
  className: string;
  tooltip?: string | undefined;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { sub } = tallyLabel(tally);
  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next && isPhone())}>
      <PopoverTrigger asChild>
        <button type="button" title={tooltip} className={cn(className, "w-full sm:cursor-default")}>
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto space-y-0.5 px-3 py-2 text-center" sideOffset={6}>
        <p className="text-xs text-muted-foreground">{heading}</p>
        <p className={cn("num text-base font-semibold", TONE_TEXT[tallyTone(tally)])}>
          {fullText(tally)}
        </p>
        {tally.pnl !== null && sub !== null && (
          <p className="num text-xs text-muted-foreground">{sub}</p>
        )}
        <p className="text-xs text-muted-foreground">{plural(tally.trades)}</p>
      </PopoverContent>
    </Popover>
  );
}

/** One day of the month: green / red fill when it has trades, a quiet inset cell when it has none. */
export function ViewerDayCell({ cell, isToday }: { cell: ViewerCell; isToday: boolean }) {
  if (cell.day === null) return <div aria-hidden />;
  const { tally } = cell;
  const tone = tally ? tallyTone(tally) : "flat";

  const className = cn(
    "flex min-h-14 min-w-0 flex-col justify-between rounded-lg p-1.5 text-left sm:min-h-20 sm:p-2.5",
    tone === "profit"
      ? "border border-profit/20 bg-profit/10"
      : tone === "loss"
        ? "border border-loss/20 bg-loss/10"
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
        {tally && (
          <span className="hidden truncate text-xs text-muted-foreground xl:inline">
            {plural(tally.trades)}
          </span>
        )}
      </div>
      {tally ? (
        <Amount tally={tally} className="text-xs sm:text-sm" />
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      )}
    </>
  );

  if (!tally) {
    return (
      <div title={cell.day} className={className}>
        {body}
      </div>
    );
  }
  return (
    <TapForFullAmount
      heading={formatTradeDate(`${cell.day}T12:00:00`)}
      tally={tally}
      className={className}
      tooltip={`${cell.day}: ${fullText(tally)} · ${plural(tally.trades)}`}
    >
      {body}
    </TapForFullAmount>
  );
}

/** The last column: the week's total. */
export function ViewerWeekCell({ week }: { week: ViewerWeek }) {
  const className =
    "surface-inset flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 p-1.5 sm:min-h-20 sm:p-2.5";
  if (week.tally === null) {
    return (
      <div className={className}>
        <span className="text-xs text-muted-foreground">—</span>
      </div>
    );
  }
  return (
    <TapForFullAmount heading="Week total" tally={week.tally} className={className}>
      <Amount tally={week.tally} className="text-center text-xs sm:text-sm" />
      <span className="hidden text-xs text-muted-foreground sm:inline">
        {plural(week.tally.trades)}
      </span>
    </TapForFullAmount>
  );
}
