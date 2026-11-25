import { useMemo, useState } from "react";
import { Page } from "@/components/common/page";
import { SectionCard } from "@/components/common/section-card";
import { PAGES } from "@/config/pages";
import { MonthNav } from "@/features/calendar/month-nav";
import { ViewerDayCell, ViewerWeekCell } from "@/features/viewer/viewer-calendar-cells";
import { ViewerCalendarSummary } from "@/features/viewer/viewer-stats";
import { currentMonth, monthLabel, type MonthRef } from "@/lib/calendar";
import { dateToDay } from "@/lib/trades";
import {
  buildViewerMonth,
  lastViewerMonth,
  viewerMonthSummary,
  type ViewerWeek,
} from "@/lib/viewer";
import type { ViewerTrade } from "@/types/share";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LEGEND = [
  { label: "Profit", dot: "bg-profit" },
  { label: "Loss", dot: "bg-loss" },
  { label: "No trades", dot: "bg-muted-foreground" },
];

/** Sunday-first month grid with a "Week" total column and a legend (as on the journal's Calendar). */
function ViewerCalendarGrid({ weeks, today }: { weeks: ViewerWeek[]; today: string }) {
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

function WeekRow({ week, today }: { week: ViewerWeek; today: string }) {
  return (
    <>
      {week.cells.map((cell) => (
        <ViewerDayCell key={cell.key} cell={cell} isToday={cell.day === today} />
      ))}
      <ViewerWeekCell week={week} />
    </>
  );
}

/**
 * The journal's Calendar page, read-only: the same header, month arrows, six tiles and month grid.
 * An investor sees dollars, a friend sees R. It opens on the month of the newest trade.
 */
export function ViewerCalendar({ trades, money }: { trades: ViewerTrade[]; money: boolean }) {
  const [picked, setPicked] = useState<MonthRef | null>(null);
  const month = useMemo<MonthRef>(
    () => picked ?? lastViewerMonth(trades) ?? currentMonth(),
    [picked, trades],
  );
  const weeks = useMemo(() => buildViewerMonth(trades, month, money), [trades, month, money]);
  const summary = useMemo(() => viewerMonthSummary(trades, month, money), [trades, month, money]);

  return (
    <Page
      title={PAGES.calendar.title}
      subtitle={PAGES.calendar.description}
      actions={<MonthNav month={month} onChange={setPicked} />}
    >
      <ViewerCalendarSummary summary={summary} label={monthLabel(month)} />
      <SectionCard>
        <ViewerCalendarGrid weeks={weeks} today={dateToDay(new Date())} />
      </SectionCard>
    </Page>
  );
}
