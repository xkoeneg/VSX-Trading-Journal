import type { MonthRef } from "@/lib/calendar";
import { dateToDay } from "@/lib/trades";
import type { NewTrade, RulesStatus, Trade } from "@/types/trading";

const pad = (n: number) => String(n).padStart(2, "0");
const time = (t: Trade) => Date.parse(t.openedAt);

/**
 * Newest first. Trades opened at the same time (trade times are often saved to the minute) go by
 * trade number, the higher one first, so #9 never shows below #8.
 */
const newestFirst = (a: Trade, b: Trade) => time(b) - time(a) || b.tradeNumber - a.tradeNumber;

/**
 * A trade is reviewed once it has a rules status AND at least one emotion. Until then it waits in
 * Pending Review (mistakes are optional and do not count).
 */
export const isReviewed = (t: Trade) => t.rules !== null && t.emotions.length > 0;

/** The trades still waiting for their review, newest first (same time: higher trade # first). */
export const pendingTrades = (trades: Trade[]) =>
  trades.filter((t) => !isReviewed(t)).sort(newestFirst);

/** The reviewed trades, newest first (same time: higher trade # first). */
export const reviewedTrades = (trades: Trade[]) => trades.filter(isReviewed).sort(newestFirst);

export interface DisciplineStats {
  followed: number;
  broken: number;
  /** followed + broken. */
  reviewed: number;
  /** 0–100: share of the reviewed trades that followed the rules (0 when none is reviewed). */
  followRate: number;
  /** Average of the losing trades that broke the rules (negative), 0 when there is none. */
  avgLossBroken: number;
}

/** The four numbers at the top of the page. Trades still pending are not counted. */
export function disciplineStats(trades: Trade[]): DisciplineStats {
  let followed = 0;
  let broken = 0;
  let lossSum = 0;
  let losses = 0;
  for (const t of trades) {
    if (!isReviewed(t)) continue;
    if (t.rules === "followed") followed += 1;
    else {
      broken += 1;
      if (t.pnl < 0) {
        lossSum += t.pnl;
        losses += 1;
      }
    }
  }
  const reviewed = followed + broken;
  return {
    followed,
    broken,
    reviewed,
    followRate: reviewed === 0 ? 0 : (followed / reviewed) * 100,
    avgLossBroken: losses === 0 ? 0 : lossSum / losses,
  };
}

/** clean = every trade of the day was reviewed and followed · broken = at least one broke the rules · pending = not fully reviewed yet. */
export type DayStatus = "clean" | "broken" | "pending";

/** The status of every local day ("YYYY-MM-DD") that has trades. A broken trade wins over a pending one. */
export function dayStatuses(trades: Trade[]): Map<string, DayStatus> {
  const days = new Map<string, { broken: boolean; pending: boolean }>();
  for (const t of trades) {
    const day = dateToDay(new Date(t.openedAt));
    const state = days.get(day) ?? { broken: false, pending: false };
    if (!isReviewed(t)) state.pending = true;
    else if (t.rules === "broken") state.broken = true;
    days.set(day, state);
  }
  const result = new Map<string, DayStatus>();
  for (const [day, { broken, pending }] of days) {
    result.set(day, broken ? "broken" : pending ? "pending" : "clean");
  }
  return result;
}

export interface DayStreaks {
  /** Clean days in a row up to the latest judged day; one broken day sends it back to 0. */
  current: number;
  best: number;
  /** Every clean day ever. */
  total: number;
}

/** Perfect days only. A pending day neither adds to the streak nor breaks it. */
export function dayStreaks(statuses: Map<string, DayStatus>): DayStreaks {
  let current = 0;
  let best = 0;
  let total = 0;
  for (const day of [...statuses.keys()].sort()) {
    const status = statuses.get(day);
    if (status === "clean") {
      current += 1;
      total += 1;
      best = Math.max(best, current);
    } else if (status === "broken") {
      current = 0;
    }
  }
  return { current, best, total };
}

/** Total clean days needed for each tier. */
export const MILESTONES = [
  { name: "Bronze", days: 7 },
  { name: "Silver", days: 14 },
  { name: "Gold", days: 30 },
  { name: "Platinum", days: 60 },
  { name: "Diamond", days: 90 },
] as const;

export const milestoneTier = (totalCleanDays: number): string =>
  [...MILESTONES].reverse().find((m) => totalCleanDays >= m.days)?.name ?? "Unranked";

export interface DisciplineCell {
  key: string;
  /** Local "YYYY-MM-DD", or null for the blank cells before the 1st / after the last day. */
  day: string | null;
  dayOfMonth: number;
  status: DayStatus | null;
}

/** One month as a flat list of cells, Monday first, in whole weeks of 7. */
export function disciplineMonth(
  statuses: Map<string, DayStatus>,
  { year, month }: MonthRef,
): DisciplineCell[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const slots = Math.ceil((lead + daysInMonth) / 7) * 7;
  return Array.from({ length: slots }, (_, slot) => {
    const dayOfMonth = slot - lead + 1;
    if (dayOfMonth < 1 || dayOfMonth > daysInMonth) {
      return { key: `blank-${slot}`, day: null, dayOfMonth: 0, status: null };
    }
    const day = `${year}-${pad(month + 1)}-${pad(dayOfMonth)}`;
    return { key: day, day, dayOfMonth, status: statuses.get(day) ?? null };
  });
}

export const RANGES = [
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "30d", label: "Last 30 Days" },
  { value: "all", label: "All Time" },
] as const;
export type DisciplineRange = (typeof RANGES)[number]["value"];

/** Is the trade inside the range? Weeks start on Monday; days are the user's local days. */
export function inRange(t: Trade, range: DisciplineRange, now = new Date()): boolean {
  if (range === "all") return true;
  const day = dateToDay(new Date(t.openedAt));
  if (range === "month") return day.startsWith(dateToDay(now).slice(0, 7));
  const back = range === "week" ? (now.getDay() + 6) % 7 : 29;
  return day >= dateToDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back));
}

/** Reviewed trades in a row that followed the rules, counting back from the latest one. */
export function tradeStreak(trades: Trade[]): number {
  let count = 0;
  for (const t of reviewedTrades(trades)) {
    if (t.rules !== "followed") break;
    count += 1;
  }
  return count;
}

export interface NameCount {
  name: string;
  count: number;
}

/** How many reviewed trades picked each name (emotions, mistakes), most picked first. */
export function topCounts(trades: Trade[], pick: (t: Trade) => string[]): NameCount[] {
  const counts = new Map<string, number>();
  for (const t of reviewedTrades(trades)) {
    for (const name of new Set(pick(t))) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface ReviewInput {
  rules: RulesStatus;
  emotions: string[];
  mistakes: string[];
  /** The performance evaluation summary; saved as the trade's lessons. */
  summary: string;
}

/** The trade as it is saved when its review is done. The first review time is kept on a re-review. */
export function reviewedTrade(trade: Trade, input: ReviewInput, now = new Date()): NewTrade {
  const { id: _id, ...rest } = trade;
  const summary = input.summary.trim();
  return {
    ...rest,
    rules: input.rules,
    emotions: input.emotions,
    mistakes: input.mistakes,
    lessons: summary === "" ? null : summary,
    reviewedAt: trade.reviewedAt ?? now.toISOString(),
  };
}
