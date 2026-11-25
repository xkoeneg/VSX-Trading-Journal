import { CalendarDayCell, CalendarWeekCell } from "@/features/calendar/calendar-cells";
import type { CalendarWeek } from "@/lib/calendar";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LEGEND = [
  { label: "Profit", dot: "bg-profit" },
  { label: "Loss", dot: "bg-loss" },
  { label: "No trades", dot: "bg-muted-foreground" },
];

/** Sunday-first month grid with a "Week" total column and a legend. `today` is a local "YYYY-MM-DD". */
export function CalendarGrid({ weeks, today }: { weeks: CalendarWeek[]; today: string }) {
  return (
    <>
      <div className="grid grid-cols-8 gap-1 sm:gap-2">
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-1 text-center text-xs font-medium text-muted-foreground">
            {d}
          </div>
        ))}
        <div className="pb-1 text-center text-xs font-medium text-muted-foreground">
          <span className="sm:hidden">Wk</span>
          <span className="hidden sm:inline">Week</span>
        </div>
        {weeks.map((week) => (
          <WeekRow key={week.id} week={week} today={today} />
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4">
        {LEGEND.map(({ label, dot }) => (
          <li key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={`size-2 rounded-full ${dot}`} />
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

function WeekRow({ week, today }: { week: CalendarWeek; today: string }) {
  return (
    <>
      {week.cells.map((cell) => (
        <CalendarDayCell key={cell.key} cell={cell} isToday={cell.day === today} />
      ))}
      <CalendarWeekCell week={week} />
    </>
  );
}
