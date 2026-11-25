import { DEFAULT_LIFE_STATE, EMPTY_CONFIG, MAX_DAYS, MAX_TOKENS } from "@/lib/life";
import {
  WEEKDAYS,
  type ChallengeConfig,
  type ChallengePreset,
  type DayLog,
  type LifeState,
  type RoutineCategory,
  type RoutineItem,
  type Weekday,
  type WeeklyItem,
} from "@/types/life";
import { JOURNAL_COLORS, type JournalColor } from "@/types/trading";

/** One row of `life_discipline` (the user's single challenge). The JSON columns are untrusted. */
export interface LifeRow {
  config: unknown;
  start_date: string | null;
  logs: unknown;
  presets: unknown;
}

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const recs = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter(isRec) : []);
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const strs = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const int = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) ? Math.min(max, Math.max(min, v)) : fallback;

const itemFromJson = (r: Rec): RoutineItem => ({
  id: str(r["id"]),
  text: str(r["text"]),
  since: str(r["since"], "0000-00-00"),
});

const categoryFromJson = (r: Rec): RoutineCategory => ({
  id: str(r["id"]),
  label: str(r["label"]),
  color: (JOURNAL_COLORS as readonly string[]).includes(str(r["color"]))
    ? (r["color"] as JournalColor)
    : "none",
  iconKind: r["iconKind"] === "emoji" ? "emoji" : "icon",
  iconValue: typeof r["iconValue"] === "string" ? r["iconValue"] : null,
  items: recs(r["items"])
    .map(itemFromJson)
    .filter((i) => i.id !== ""),
});

const weeklyFromJson = (r: Rec): WeeklyItem => ({
  ...itemFromJson(r),
  days: strs(r["days"]).filter((d): d is Weekday => (WEEKDAYS as readonly string[]).includes(d)),
});

export function configFromJson(json: unknown): ChallengeConfig {
  if (!isRec(json)) return EMPTY_CONFIG;
  return {
    title: str(json["title"]),
    motto: str(json["motto"]),
    durationDays: int(json["durationDays"], EMPTY_CONFIG.durationDays, 1, MAX_DAYS),
    recheckTokens: int(json["recheckTokens"], EMPTY_CONFIG.recheckTokens, 0, MAX_TOKENS),
    categories: recs(json["categories"])
      .map(categoryFromJson)
      .filter((c) => c.id !== ""),
    weeklyEnabled: json["weeklyEnabled"] === true,
    weekly: recs(json["weekly"])
      .map(weeklyFromJson)
      .filter((i) => i.id !== ""),
  };
}

function logsFromJson(json: unknown): Record<string, DayLog> {
  if (!isRec(json)) return {};
  const logs: Record<string, DayLog> = {};
  for (const [day, value] of Object.entries(json)) {
    if (!isRec(value)) continue;
    logs[day] = {
      done: strs(value["done"]),
      recheck: value["recheck"] === true,
      reason: typeof value["reason"] === "string" ? value["reason"] : null,
      note: typeof value["note"] === "string" ? value["note"] : null,
    };
  }
  return logs;
}

const presetsFromJson = (json: unknown): ChallengePreset[] =>
  recs(json)
    .map((r) => ({ id: str(r["id"]), name: str(r["name"]), config: configFromJson(r["config"]) }))
    .filter((p) => p.id !== "" && p.name !== "");

export const lifeFromRow = (row: LifeRow | null): LifeState =>
  row === null
    ? DEFAULT_LIFE_STATE
    : {
        config: configFromJson(row.config),
        startDate: row.start_date,
        logs: logsFromJson(row.logs),
        presets: presetsFromJson(row.presets),
      };

/** Only what changed is written, so saving the logs never overwrites the setup. */
export function lifeToRow(change: Partial<LifeState>): Partial<LifeRow> {
  const row: Partial<LifeRow> = {};
  if (change.config !== undefined) row.config = change.config;
  if (change.startDate !== undefined) row.start_date = change.startDate;
  if (change.logs !== undefined) row.logs = change.logs;
  if (change.presets !== undefined) row.presets = change.presets;
  return row;
}
