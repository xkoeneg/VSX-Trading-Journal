import { useMemo, useState } from "react";
import { Page } from "@/components/common/page";
import { SectionCard } from "@/components/common/section-card";
import { PAGES } from "@/config/pages";
import { CalendarGrid } from "@/features/calendar/calendar-grid";
import { CalendarSummary } from "@/features/calendar/calendar-summary";
import { MonthNav } from "@/features/calendar/month-nav";
import {
  buildMonth,
  currentMonth,
  lastTradeMonth,
  monthLabel,
  monthSummary,
  monthTrades,
  type MonthRef,
} from "@/lib/calendar";
import { dateToDay } from "@/lib/trades";
import { useAccounts } from "@/providers/accounts-provider";
import { useVisibleTrades } from "@/providers/use-visible-trades";

export function CalendarPage() {
  const trades = useVisibleTrades();
  const { selectedAccountIds } = useAccounts();
  const selection = selectedAccountIds.join("|");
  // The month the user picked, remembered together with the accounts it was picked for: changing
  // the account filter forgets it, so the calendar opens on the last trade of those accounts again.
  const [picked, setPicked] = useState<{ selection: string; month: MonthRef } | null>(null);

  const month = useMemo<MonthRef>(
    () =>
      picked !== null && picked.selection === selection
        ? picked.month
        : (lastTradeMonth(trades) ?? currentMonth()),
    [picked, selection, trades],
  );

  const inMonth = useMemo(() => monthTrades(trades, month), [trades, month]);
  const weeks = useMemo(() => buildMonth(inMonth, month), [inMonth, month]);
  const summary = useMemo(() => monthSummary(inMonth), [inMonth]);

  return (
    <Page
      title={PAGES.calendar.title}
      subtitle={PAGES.calendar.description}
      actions={
        <MonthNav month={month} onChange={(next) => setPicked({ selection, month: next })} />
      }
    >
      <CalendarSummary summary={summary} label={monthLabel(month)} />
      <SectionCard>
        <CalendarGrid weeks={weeks} today={dateToDay(new Date())} />
      </SectionCard>
    </Page>
  );
}
