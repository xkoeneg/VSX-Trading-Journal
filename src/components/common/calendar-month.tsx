import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { monthGrid } from "@/lib/date-picker";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

interface Day {
  y: number;
  m: number;
  d: number;
}

const sameDay = (a: Day, b: Day | null) => b !== null && a.y === b.y && a.m === b.m && a.d === b.d;
const dayKey = (d: Day) => d.y * 10_000 + d.m * 100 + d.d;

/** A from/to range to paint across the grid (either end may be open). */
export interface DayRange {
  from: Day | null;
  to: Day | null;
}

/** One month of the date picker: header with month arrows, weekday row and 6 weeks of big, easy-to-hit days. */
export function CalendarMonth({
  year,
  month,
  selected,
  range,
  today,
  onPick,
  onMonthChange,
}: {
  year: number;
  month: number;
  /** The picked day (single mode). */
  selected: Day | null;
  /** Range mode: the days between `from` and `to` get a band and both ends are highlighted. */
  range?: DayRange | undefined;
  today: Day;
  onPick: (day: Day) => void;
  /** -1 = previous month, 1 = next month. */
  onMonthChange: (delta: number) => void;
}) {
  const title = new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  return (
    <div>
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          aria-label="Previous month"
          onClick={() => onMonthChange(-1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <p className="text-sm font-semibold tracking-tight">{title}</p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          aria-label="Next month"
          onClick={() => onMonthChange(1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-[11px] text-muted-foreground">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="py-1">
            {w}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {monthGrid(year, month).map((cell) => {
          const isSelected =
            sameDay(cell, selected) ||
            sameDay(cell, range?.from ?? null) ||
            sameDay(cell, range?.to ?? null);
          const key = dayKey(cell);
          const lo = range?.from ? dayKey(range.from) : null;
          const hi = range?.to ? dayKey(range.to) : null;
          // A band behind the days from `from` to `to`, rounded at its two ends.
          const inBand = lo !== null && hi !== null && key >= lo && key <= hi && lo !== hi;
          const label = new Date(cell.y, cell.m, cell.d).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          });
          return (
            <div
              key={`${cell.m}-${cell.d}`}
              className={cn(
                "grid place-items-center",
                inBand && "bg-accent",
                inBand && key === lo && "rounded-l-lg",
                inBand && key === hi && "rounded-r-lg",
              )}
            >
              <button
                type="button"
                aria-label={label}
                aria-pressed={isSelected}
                onClick={() => onPick(cell)}
                className={cn(
                  "num grid size-9 place-items-center rounded-lg border border-transparent text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  isSelected
                    ? "bg-primary font-semibold text-primary-foreground"
                    : cn(
                        inBand
                          ? "hover:bg-primary/20"
                          : "hover:bg-accent hover:text-accent-foreground",
                        cell.inMonth ? "text-foreground" : "text-muted-foreground/40",
                        sameDay(cell, today) && "border-primary/60 text-primary",
                      ),
                )}
              >
                {cell.d}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
