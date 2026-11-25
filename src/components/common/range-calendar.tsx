import { useState } from "react";
import { CalendarMonth } from "@/components/common/calendar-month";
import { Button } from "@/components/ui/button";
import {
  formatLocalDateTime,
  localDateTimeOf,
  parseLocalDateTime,
  shiftMonth,
} from "@/lib/date-picker";

const toDay = (value: string | null) => {
  const parsed = value ? parseLocalDateTime(value) : null;
  return parsed ? { y: parsed.y, m: parsed.m, d: parsed.d } : null;
};
const toText = (day: { y: number; m: number; d: number }) =>
  formatLocalDateTime({ ...day, hh: 0, mm: 0 }, false);

/**
 * The inside of a date-range popover: one themed month, click a first day then a last day. Days are
 * "YYYY-MM-DD" texts (null = open ended). A first click starts a new range ("From …"); the second
 * click ends it (picking an earlier day swaps the two); clicking again starts over.
 */
export function RangeCalendar({
  from,
  to,
  onChange,
  onDone,
}: {
  from: string | null;
  to: string | null;
  onChange: (from: string | null, to: string | null) => void;
  onDone: () => void;
}) {
  const today = localDateTimeOf(new Date());
  const anchor = toDay(from ?? to) ?? today;
  const [view, setView] = useState({ year: anchor.y, month: anchor.m });

  function pick(day: { y: number; m: number; d: number }) {
    const text = toText(day);
    if (from === null || to !== null) onChange(text, null);
    else if (text < from) onChange(text, from);
    else onChange(from, text);
  }

  return (
    <div className="grid gap-3">
      <CalendarMonth
        year={view.year}
        month={view.month}
        selected={null}
        range={{ from: toDay(from), to: toDay(to) }}
        today={today}
        onPick={pick}
        onMonthChange={(delta) => setView((v) => shiftMonth(v.year, v.month, delta))}
      />
      <div className="flex items-center justify-between border-t pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={from === null && to === null}
          onClick={() => onChange(null, null)}
        >
          Clear
        </Button>
        <Button type="button" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
