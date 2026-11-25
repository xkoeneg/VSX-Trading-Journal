import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { CalendarMonth } from "@/components/common/calendar-month";
import { TimeField } from "@/components/common/time-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  formatLocalDateTime,
  formatPickerValue,
  localDateTimeOf,
  parseLocalDateTime,
  shiftMonth,
} from "@/lib/date-picker";

/**
 * Themed date (+ time) picker that replaces the browser's own date inputs. The value is plain text
 * in the user's timezone, "2026-10-30T13:26" (or "2026-10-30" with `withTime={false}"): the same
 * format as `<input type="datetime-local">`, so forms keep working. `name` adds a hidden input, so the
 * value is part of FormData.
 */
export function DateTimePicker({
  value,
  onChange,
  name,
  id,
  withTime = true,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  name?: string | undefined;
  id?: string | undefined;
  withTime?: boolean;
  placeholder?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const current = parseLocalDateTime(value);
  const now = localDateTimeOf(new Date());
  // The month on show: starts at the picked date (or today) and moves with the arrows.
  const [view, setView] = useState(() => ({ year: (current ?? now).y, month: (current ?? now).m }));

  function change(next: { y: number; m: number; d: number; hh: number; mm: number }) {
    onChange(formatLocalDateTime(next, withTime));
  }

  function openChanged(next: boolean) {
    if (next) {
      const shown = parseLocalDateTime(value) ?? localDateTimeOf(new Date());
      setView({ year: shown.y, month: shown.m });
    }
    setOpen(next);
  }

  return (
    <Popover open={open} onOpenChange={openChanged}>
      <div className="relative">
        <CalendarDays className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <PopoverTrigger asChild>
          <Input
            id={id}
            type="text"
            readOnly
            className="cursor-pointer pl-9"
            placeholder={placeholder ?? (withTime ? "Pick date & time" : "Pick a date")}
            value={current ? formatPickerValue(current, withTime) : ""}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                e.preventDefault();
                openChanged(true);
              }
            }}
          />
        </PopoverTrigger>
        {name && <input type="hidden" name={name} value={value} />}
      </div>
      <PopoverContent align="start" className="w-80 p-3">
        <div className="grid gap-3">
          <CalendarMonth
            year={view.year}
            month={view.month}
            selected={current}
            today={now}
            onMonthChange={(delta) => setView((v) => shiftMonth(v.year, v.month, delta))}
            onPick={(day) => {
              change({ ...day, hh: current?.hh ?? now.hh, mm: current?.mm ?? now.mm });
              if (!withTime) setOpen(false);
            }}
          />
          {withTime && (
            <div className="border-t pt-3">
              <TimeField
                hh={current?.hh ?? now.hh}
                mm={current?.mm ?? now.mm}
                onChange={(hh, mm) => change({ ...(current ?? now), hh, mm })}
              />
            </div>
          )}
          <div className="flex items-center justify-between border-t pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                const today = localDateTimeOf(new Date());
                change(today);
                setView({ year: today.y, month: today.m });
              }}
            >
              {withTime ? "Now" : "Today"}
            </Button>
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
