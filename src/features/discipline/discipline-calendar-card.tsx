import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { PopoverArrow } from "@/components/common/popover-arrow";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DAY_STATUS_CLASS, DAY_STATUS_LABEL, longDate } from "@/features/discipline/day-status";
import { DayTrades } from "@/features/discipline/day-trades";
import {
  currentMonth,
  lastTradeMonth,
  monthLabel,
  shiftMonth,
  type MonthRef,
} from "@/lib/calendar";
import { disciplineMonth, type DayStatus } from "@/lib/discipline";
import { dateToDay } from "@/lib/trades";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

const WEEKDAYS = [
  { key: "mon", label: "M" },
  { key: "tue", label: "T" },
  { key: "wed", label: "W" },
  { key: "thu", label: "T" },
  { key: "fri", label: "F" },
  { key: "sat", label: "S" },
  { key: "sun", label: "S" },
];

const LEGEND = [
  { label: "100% followed", dot: "bg-profit" },
  { label: "Rule broken", dot: "bg-loss" },
  { label: "Pending", dot: "bg-chart-3" },
  { label: "No trades", dot: "bg-muted-foreground" },
];

/** The sticky top bar is `h-16` (64px) in `top-bar.tsx`, plus a little room. Change both together. */
const TOP_BAR_CLEARANCE = 64 + 12;

/** The ring of the open (selected) day takes the day's own colour, so it never says the opposite. */
const SELECTED_RING: Record<DayStatus, string> = {
  clean: "data-[state=open]:ring-profit",
  broken: "data-[state=open]:ring-loss",
  pending: "data-[state=open]:ring-chart-3",
};

const time = (t: Trade) => Date.parse(t.openedAt);

/** Every trade by its local day ("YYYY-MM-DD"), oldest first inside a day. */
function tradesByDay(trades: Trade[]) {
  const days = new Map<string, Trade[]>();
  for (const t of trades) {
    const day = dateToDay(new Date(t.openedAt));
    const list = days.get(day);
    if (list === undefined) days.set(day, [t]);
    else list.push(t);
  }
  for (const list of days.values()) {
    list.sort((a, b) => time(a) - time(b) || a.tradeNumber - b.tradeNumber);
  }
  return days;
}

/**
 * A month where each day is green (all followed), red (a rule broken) or amber (not reviewed yet).
 * The month fills the whole card. The day boxes keep a minimum height and the rows share any
 * leftover height, so they never get squashed or stretched tall; the legend sits below with its
 * own gap. A coloured day is a button: it opens a small popup with every trade of that day, and
 * a trade there opens its review. Days without trades stay plain boxes.
 */
export function DisciplineCalendarCard({
  trades,
  statuses,
  accountName,
  onOpenTrade,
  className,
}: {
  trades: Trade[];
  statuses: Map<string, DayStatus>;
  /** Shown beside each trade in the day popup; leave out to hide the account. */
  accountName?: ((accountId: string) => string) | undefined;
  /** Opens a trade's review when it is clicked in the day popup. */
  onOpenTrade?: ((trade: Trade) => void) | undefined;
  className?: string | undefined;
}) {
  const [month, setMonth] = useState<MonthRef>(() => lastTradeMonth(trades) ?? currentMonth());
  const cells = useMemo(() => disciplineMonth(statuses, month), [statuses, month]);
  const byDay = useMemo(() => tradesByDay(trades), [trades]);
  // The day whose popup is open. The popup closes before a trade's review opens.
  const [openDay, setOpenDay] = useState<string | null>(null);
  const today = dateToDay(new Date());

  return (
    <SectionCard title="Discipline Calendar" className={className}>
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="bg-card"
          aria-label="Previous month"
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-sm font-medium">{monthLabel(month)}</span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="bg-card"
          aria-label="Next month"
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEKDAYS.map((d) => (
          <div key={d.key} className="pb-1 text-center text-xs text-muted-foreground">
            {d.label}
          </div>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7 gap-1.5 sm:gap-2">
        {cells.map((cell) => {
          if (cell.day === null) return <div key={cell.key} aria-hidden />;
          const dayTrades = byDay.get(cell.day) ?? [];
          const box = cn(
            "num grid min-h-11 place-items-center rounded-lg text-sm sm:min-h-16",
            cell.status === null
              ? "surface-inset text-muted-foreground"
              : DAY_STATUS_CLASS[cell.status],
            cell.day === today && "ring-1 ring-foreground/40",
          );
          // No trades: nothing to open.
          if (cell.status === null || dayTrades.length === 0) {
            return (
              <div key={cell.key} className={box}>
                {cell.dayOfMonth}
              </div>
            );
          }
          return (
            <Popover
              key={cell.key}
              open={openDay === cell.day}
              onOpenChange={(next) => setOpenDay(next ? cell.day : null)}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={`${longDate(cell.day)}, ${DAY_STATUS_LABEL[cell.status]}, ${dayTrades.length} ${dayTrades.length === 1 ? "trade" : "trades"}`}
                  className={cn(
                    box,
                    "cursor-pointer transition hover:brightness-125 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none data-[state=open]:ring-2",
                    SELECTED_RING[cell.status],
                  )}
                >
                  {cell.dayOfMonth}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="center"
                // Keep clear of the sticky top bar, and hide the popup while its day is out of view.
                collisionPadding={{ top: TOP_BAR_CLEARANCE, right: 12, bottom: 12, left: 12 }}
                hideWhenDetached
                // The theme's own popover colour. Lifted off the card behind it by a clear edge, a dark halo and a deep shadow.
                className="w-80 border-foreground/25 bg-popover p-0 shadow-2xl ring-4 ring-background/70"
              >
                <DayTrades
                  day={cell.day}
                  status={cell.status}
                  trades={dayTrades}
                  accountName={accountName}
                  onOpenTrade={
                    onOpenTrade &&
                    ((t) => {
                      setOpenDay(null);
                      onOpenTrade(t);
                    })
                  }
                />
                <PopoverArrow />
              </PopoverContent>
            </Popover>
          );
        })}
      </div>
      <ul className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4">
        {LEGEND.map(({ label, dot }) => (
          <li key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={`size-2 rounded-full ${dot}`} />
            {label}
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
