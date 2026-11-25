import { getSupabase } from "@/lib/supabase/client";
import type { CalendarEvent } from "@/lib/economic-calendar";

/**
 * Past events that printed an actual are kept in the `economic_events` table (one row per user and
 * event), so a past day can still be read after the feed moves on, on any device.
 */
const TABLE = "economic_events";
const KEEP_DAYS = 45;
/** The browser copy of the first version; it is moved to the table once, then removed. */
const OLD_LOCAL_KEY = "vsx.economicCalendar.pastEvents.v1";

interface Stored extends Omit<CalendarEvent, "at"> {
  at: string;
}

const toStored = (e: CalendarEvent): Stored => ({ ...e, at: e.at?.toISOString() ?? "" });
const fromStored = (s: Stored): CalendarEvent => ({
  ...s,
  at: s.at === "" ? null : new Date(s.at),
});

const sourceOf = (e: CalendarEvent) =>
  e.id.startsWith("forexfactory|") ? "forexfactory" : "myfxbook";

/** Events with a time and a printed actual: the only ones worth keeping. */
export const isKeepable = (e: CalendarEvent): boolean => e.actual !== "" && e.at !== null;

function oldLocalEvents(): CalendarEvent[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(OLD_LOCAL_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as Stored[]).map(fromStored) : [];
  } catch {
    return [];
  }
}

/** The saved events, newest 45 days. Empty when the table cannot be read (not signed in, offline). */
export async function loadPastEvents(): Promise<CalendarEvent[]> {
  const since = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("event")
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(2000);
  if (error) return [];
  const saved = (data as { event: Stored }[]).map((row) => fromStored(row.event));

  // One-time move of what the first version saved in this browser.
  const local = oldLocalEvents().filter(isKeepable);
  if (local.length > 0) {
    const known = new Set(saved.map((e) => e.id));
    const fresh = local.filter((e) => !known.has(e.id));
    if (fresh.length === 0 || (await savePastEvents(fresh))) {
      try {
        window.localStorage.removeItem(OLD_LOCAL_KEY);
      } catch {
        // Nothing to do; it is only a leftover.
      }
    }
    return [...saved, ...fresh];
  }
  return saved;
}

/** Saves (or updates) events; resolves false when it could not. */
export async function savePastEvents(events: CalendarEvent[]): Promise<boolean> {
  if (events.length === 0) return true;
  const rows = events.map((e) => ({
    id: e.id,
    source: sourceOf(e),
    at: e.at?.toISOString(),
    event: toStored(e),
  }));
  const { error } = await getSupabase().from(TABLE).upsert(rows, { onConflict: "user_id,id" });
  return error === null;
}

/**
 * The events from `live` that are not saved yet (or whose actual changed): what to write. Pure, so
 * the card only writes when something is new.
 */
export function eventsToSave(saved: CalendarEvent[], live: CalendarEvent[]): CalendarEvent[] {
  const byId = new Map(saved.map((e) => [e.id, e]));
  return live.filter((e) => {
    if (!isKeepable(e)) return false;
    const old = byId.get(e.id);
    return old === undefined || old.actual !== e.actual;
  });
}

/**
 * The saved events plus the `live` ones that have an actual (a live one replaces the saved one
 * with the same id), without anything older than 45 days.
 */
export function mergePastEvents(
  saved: CalendarEvent[],
  live: CalendarEvent[],
  now: Date = new Date(),
): CalendarEvent[] {
  const byId = new Map(saved.map((e) => [e.id, e]));
  for (const e of live) if (isKeepable(e)) byId.set(e.id, e);
  const oldest = now.getTime() - KEEP_DAYS * 86_400_000;
  return [...byId.values()].filter((e) => e.at !== null && e.at.getTime() >= oldest);
}
