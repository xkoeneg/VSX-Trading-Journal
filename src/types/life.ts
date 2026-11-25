import type { RuleIconKind } from "@/types/playbook";
import type { JournalColor } from "@/types/trading";

/** The days of the week, Monday first, as they are saved and shown on the day buttons. */
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/**
 * One thing to do. `since` is the day it was added to the challenge ("YYYY-MM-DD"): a day only asks
 * for the items that existed on it, so adding an item later never turns a finished day into a failed one.
 */
export interface RoutineItem {
  id: string;
  text: string;
  since: string;
}

/** A daily routine with its own look, like a playbook pillar: "Morning", "Body", "Trading". */
export interface RoutineCategory {
  id: string;
  label: string;
  color: JournalColor;
  iconKind: RuleIconKind;
  iconValue: string | null;
  items: RoutineItem[];
}

/** An item that only applies on some weekdays ("Meal prep" on Sundays). */
export interface WeeklyItem extends RoutineItem {
  days: Weekday[];
}

/** Everything the user sets up for a challenge. */
export interface ChallengeConfig {
  title: string;
  motto: string;
  durationDays: number;
  /** How many missed days can be saved with a re-check. */
  recheckTokens: number;
  categories: RoutineCategory[];
  weeklyEnabled: boolean;
  weekly: WeeklyItem[];
}

/** What was logged on one day. A day with no entry is simply "nothing ticked". */
export interface DayLog {
  /** Ids of the items ticked. */
  done: string[];
  /** The missed day was saved with a re-check token. */
  recheck: boolean;
  /** Why the day was missed. */
  reason: string | null;
  /** A note on the re-check. */
  note: string | null;
}

/** A saved setup the user can start a new challenge from. */
export interface ChallengePreset {
  id: string;
  name: string;
  config: ChallengeConfig;
}

/** The user's one challenge: its setup, when it started, what happened each day, their presets. */
export interface LifeState {
  config: ChallengeConfig;
  /** The first day ("YYYY-MM-DD"); null until a challenge has been started. */
  startDate: string | null;
  logs: Record<string, DayLog>;
  presets: ChallengePreset[];
}

/** How a day of the challenge stands. */
export type DayStatus = "upcoming" | "pending" | "complete" | "grace" | "failed";
