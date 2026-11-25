import { dateToDay, dayToDate } from "@/lib/trades";
import {
  WEEKDAYS,
  type ChallengeConfig,
  type DayLog,
  type DayStatus,
  type LifeState,
  type RoutineCategory,
  type RoutineItem,
  type Weekday,
  type WeeklyItem,
} from "@/types/life";

export const MAX_DAYS = 365;
export const MAX_TOKENS = 99;

export const WEEKDAY_NAMES: Record<Weekday, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

/** The setup a user starts from: nothing yet. */
export const EMPTY_CONFIG: ChallengeConfig = {
  title: "",
  motto: "",
  durationDays: 30,
  recheckTokens: 2,
  categories: [],
  weeklyEnabled: false,
  weekly: [],
};

export const DEFAULT_LIFE_STATE: LifeState = {
  config: EMPTY_CONFIG,
  startDate: null,
  logs: {},
  presets: [],
};

export const NO_LOG: DayLog = { done: [], recheck: false, reason: null, note: null };

export function addDays(day: string, n: number): string {
  const d = dayToDate(day);
  d.setDate(d.getDate() + n);
  return dateToDay(d);
}

export const weekdayOf = (day: string): Weekday =>
  WEEKDAYS[(dayToDate(day).getDay() + 6) % 7] ?? "Mon";

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const daysBetween = (from: string, to: string) =>
  Math.round((dayToDate(to).getTime() - dayToDate(from).getTime()) / 86_400_000);

export const logOf = (state: LifeState, day: string): DayLog => state.logs[day] ?? NO_LOG;

/** What a day asks for: the daily items that existed that day, plus the weekly items of its weekday. */
export interface DayPlan {
  categories: { category: RoutineCategory; items: RoutineItem[] }[];
  weekly: WeeklyItem[];
  ids: string[];
}

export function planFor(config: ChallengeConfig, day: string): DayPlan {
  const categories = config.categories
    .map((category) => ({ category, items: category.items.filter((i) => i.since <= day) }))
    .filter((c) => c.items.length > 0);
  const weekday = weekdayOf(day);
  const weekly = config.weeklyEnabled
    ? config.weekly.filter((i) => i.since <= day && i.days.includes(weekday))
    : [];
  const ids = [...categories.flatMap((c) => c.items.map((i) => i.id)), ...weekly.map((i) => i.id)];
  return { categories, weekly, ids };
}

/** A day is complete when it asked for something and every item is ticked. */
export const isComplete = (plan: DayPlan, log: DayLog) =>
  plan.ids.length > 0 && plan.ids.every((id) => log.done.includes(id));

export const countDone = (plan: DayPlan, log: DayLog) =>
  plan.ids.filter((id) => log.done.includes(id)).length;

/**
 * Where a day stands. Today is "pending" until everything is ticked; a past day that is not
 * complete is "failed", or "grace" when a re-check token saved it.
 */
export function dayStatus(state: LifeState, day: string, today: string): DayStatus {
  if (day > today) return "upcoming";
  const log = logOf(state, day);
  if (isComplete(planFor(state.config, day), log)) return "complete";
  if (day === today) return "pending";
  return log.recheck ? "grace" : "failed";
}

export interface GridDay {
  n: number;
  day: string;
  status: DayStatus;
  /** A reason or note was logged (a small dot on the tile). */
  logged: boolean;
}

export interface LifeStats {
  grid: GridDay[];
  completed: number;
  failed: number;
  streak: number;
  /** Percent of decided days that were completed or saved. */
  score: number;
  tokensUsed: number;
  tokensLeft: number;
  endDate: string | null;
  daysLeft: number;
  /** "Day 12" of the challenge; null before it starts. */
  dayNumber: number | null;
  today: { done: number; total: number };
}

export function lifeStats(state: LifeState, today: string): LifeStats {
  const { config, startDate } = state;
  const tokensUsed = Object.values(state.logs).filter((l) => l.recheck).length;
  const tokensLeft = Math.max(0, config.recheckTokens - tokensUsed);
  if (startDate === null) {
    return {
      grid: [],
      completed: 0,
      failed: 0,
      streak: 0,
      score: 0,
      tokensUsed,
      tokensLeft,
      endDate: null,
      daysLeft: 0,
      dayNumber: null,
      today: { done: 0, total: 0 },
    };
  }
  const grid = Array.from({ length: config.durationDays }, (_, i): GridDay => {
    const day = addDays(startDate, i);
    const log = state.logs[day];
    return {
      n: i + 1,
      day,
      status: dayStatus(state, day, today),
      logged: !!(log?.reason || log?.note),
    };
  });
  const completed = grid.filter((g) => g.status === "complete" || g.status === "grace").length;
  const failed = grid.filter((g) => g.status === "failed").length;
  const decided = completed + failed;
  // The streak counts back from today (or from the last day once the challenge is over).
  const todayAt = grid.findIndex((g) => g.day === today);
  let streak = 0;
  for (let i = todayAt === -1 ? grid.length - 1 : todayAt; i >= 0; i--) {
    const status = grid[i]?.status;
    if (status === "complete" || status === "grace") streak += 1;
    else if (status !== "pending") break;
  }
  const endDate = addDays(startDate, config.durationDays - 1);
  const inside = today >= startDate && today <= endDate;
  const plan = planFor(config, today);
  return {
    grid,
    completed,
    failed,
    streak,
    score: decided > 0 ? Math.round((completed / decided) * 100) : 0,
    tokensUsed,
    tokensLeft,
    endDate,
    daysLeft: Math.max(0, daysBetween(today, endDate)),
    dayNumber:
      today < startDate ? null : Math.min(daysBetween(startDate, today) + 1, config.durationDays),
    today: inside
      ? { done: countDone(plan, logOf(state, today)), total: plan.ids.length }
      : { done: 0, total: 0 },
  };
}

/** How many columns the progress grid uses, by length of the challenge (fewer on a phone). */
export function gridColumns(totalDays: number): { phone: number; desktop: number } {
  const desktop =
    totalDays <= 21
      ? 7
      : totalDays <= 30
        ? 10
        : totalDays <= 45
          ? 12
          : totalDays <= 60
            ? 13
            : totalDays <= 75
              ? 15
              : totalDays <= 150
                ? 20
                : totalDays <= 200
                  ? 25
                  : totalDays <= 300
                    ? 28
                    : 30;
  return { phone: Math.min(desktop, 10), desktop };
}
