import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { RangeCalendar } from "@/components/common/range-calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatTradeDate } from "@/lib/format";
import { dayToDate } from "@/lib/trades";
import { cn } from "@/lib/utils";

const dayLabel = (day: string) => formatTradeDate(dayToDate(day).toISOString());

function rangeLabel(from: string | null, to: string | null) {
  if (from && to) return from === to ? dayLabel(from) : `${dayLabel(from)} – ${dayLabel(to)}`;
  if (from) return `From ${dayLabel(from)}`;
  if (to) return `Until ${dayLabel(to)}`;
  return null;
}

/** Popover calendar that picks a from/to range (local "YYYY-MM-DD" days, null = open ended). */
export function TradeDateRange({
  from,
  to,
  onChange,
  className,
}: {
  from: string | null;
  to: string | null;
  onChange: (from: string | null, to: string | null) => void;
  className?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const label = rangeLabel(from, to);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label="Filter by date range"
          title={label ?? "Filter by date range"}
          className={cn("w-full justify-start font-normal", className)}
        >
          <CalendarDays className="size-4 text-muted-foreground" />
          <span className={cn("truncate", !label && "text-muted-foreground")}>
            {label ?? "Any date"}
          </span>
        </Button>
      </PopoverTrigger>
      {/* Mounted only while open, so it starts on the picked month every time. */}
      <PopoverContent align="start" className="w-80 p-3">
        <RangeCalendar from={from} to={to} onChange={onChange} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
