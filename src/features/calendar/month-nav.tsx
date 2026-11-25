import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSameMonth, currentMonth, monthLabel, shiftMonth, type MonthRef } from "@/lib/calendar";

/** Page action: previous / next month arrows around the month name (click it to jump back to today's month). */
export function MonthNav({
  month,
  onChange,
}: {
  month: MonthRef;
  onChange: (month: MonthRef) => void;
}) {
  const now = currentMonth();
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="bg-card"
        aria-label="Previous month"
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <ChevronLeft className="size-4" />
      </Button>
      <Button
        type="button"
        variant="outline"
        className="min-w-36 bg-card"
        aria-label="Go to current month"
        disabled={isSameMonth(month, now)}
        onClick={() => onChange(now)}
      >
        {monthLabel(month)}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="bg-card"
        aria-label="Next month"
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
