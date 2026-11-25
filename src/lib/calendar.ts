import { dateToDay, tradeStats, type TradeStats } from "@/lib/trades";
import type { Trade } from "@/types/trading";

/** A month on the calendar. `month` is 0–11 (like `Date`). */
export interface MonthRef {
  year: number;
  month: number;
}

/** What happened on one day: net P&L and how many trades were opened. */
export interface DayResult {
  pnl: number;
  trades: number;
}

export interface CalendarCell {
  key: string;
  /** Local "YYYY-MM-DD", or null for the blank cells before the 1st / after the last day. */
  day: string | null;
  dayOfMonth: number;
  /** null when no trade was opened that day. */
  result: DayResult | null;
}

export interface CalendarWeek {
  id: string;
  /** Always 7 cells, Sunday first. */
  cells: CalendarCell[];
  /** Net P&L of the week's days that are in this month. */
  pnl: number;
  trades: number;
}

export interface MonthSummary extends TradeStats {
  tradingDays: number;
  winningDays: number;
  losingDays: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

export const currentMonth = (now = new Date()): MonthRef => ({
  year: now.getFullYear(),
  month: now.getMonth(),
});

/**
 * The month of the most recent trade (by its date), or null when there are no trades.
 * The calendar opens on it, so an account whose last trade was in January shows January.
 */
export function lastTradeMonth(trades: Trade[]): MonthRef | null {
  let latest = Number.NEGATIVE_INFINITY;
  for (const t of trades) {
    const time = Date.parse(t.openedAt);
    if (time > latest) latest = time;
  }
  return Number.isFinite(latest) ? currentMonth(new Date(latest)) : null;
}

export function shiftMonth({ year, month }: MonthRef, delta: number): MonthRef {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

export const isSameMonth = (a: MonthRef, b: MonthRef) => a.year === b.year && a.month === b.month;

/** "October 2026" */
export const monthLabel = ({ year, month }: MonthRef) =>
  new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

const monthPrefix = ({ year, month }: MonthRef) => `${year}-${pad(month + 1)}`;

const tradeDay = (t: Trade) => dateToDay(new Date(t.openedAt));

/** The trades opened in that month (user's local time, same as the Trade History date filter). */
export const monthTrades = (trades: Trade[], ref: MonthRef): Trade[] => {
  const prefix = monthPrefix(ref);
  return trades.filter((t) => tradeDay(t).startsWith(prefix));
};

/** Net P&L and trade count per local day ("YYYY-MM-DD"). */
export function resultsByDay(trades: Trade[]): Map<string, DayResult> {
  const days = new Map<string, DayResult>();
  for (const t of trades) {
    const day = tradeDay(t);
    const prev = days.get(day) ?? { pnl: 0, trades: 0 };
    days.set(day, { pnl: prev.pnl + t.pnl, trades: prev.trades + 1 });
  }
  return days;
}

/** The month as weeks of 7 cells (Sunday first), with each week's total. */
export function buildMonth(trades: Trade[], ref: MonthRef): CalendarWeek[] {
  const results = resultsByDay(trades);
  const lead = new Date(ref.year, ref.month, 1).getDay();
  const daysInMonth = new Date(ref.year, ref.month + 1, 0).getDate();
  const slots = Math.ceil((lead + daysInMonth) / 7) * 7;
  const prefix = monthPrefix(ref);

  const weeks: CalendarWeek[] = [];
  let cells: CalendarCell[] = [];
  let pnl = 0;
  let count = 0;

  for (let slot = 0; slot < slots; slot += 1) {
    const dayOfMonth = slot - lead + 1;
    if (dayOfMonth < 1 || dayOfMonth > daysInMonth) {
      cells.push({ key: `blank-${slot}`, day: null, dayOfMonth: 0, result: null });
    } else {
      const day = `${prefix}-${pad(dayOfMonth)}`;
      const result = results.get(day) ?? null;
      cells.push({ key: day, day, dayOfMonth, result });
      if (result) {
        pnl += result.pnl;
        count += result.trades;
      }
    }
    if (cells.length === 7) {
      weeks.push({ id: `week-${weeks.length}`, cells, pnl, trades: count });
      cells = [];
      pnl = 0;
      count = 0;
    }
  }
  return weeks;
}

/**
 * The numbers above the calendar. `trades` = the trades of that month (see `monthTrades`).
 * Win rate is per trade (like everywhere else); winning/losing days are by the day's net P&L.
 */
export function monthSummary(trades: Trade[]): MonthSummary {
  let winningDays = 0;
  let losingDays = 0;
  const days = resultsByDay(trades);
  for (const { pnl } of days.values()) {
    if (pnl > 0) winningDays += 1;
    else if (pnl < 0) losingDays += 1;
  }
  return { ...tradeStats(trades), tradingDays: days.size, winningDays, losingDays };
}
