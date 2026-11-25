/** Where the economic calendar comes from. Both go through the `economic-calendar` Supabase function. */
export type CalendarSource = "myfxbook" | "forexfactory";

export type CalendarImpact = "high" | "medium" | "low" | "none";

/** One event of the calendar, whichever source it came from. Figures are text ("" = not out yet). */
export interface CalendarEvent {
  id: string;
  title: string;
  /** "USD", "EUR"… or "" when the country is not one of the known ones. */
  currency: string;
  impact: CalendarImpact;
  /** When it comes out; null when the feed gave no readable time. */
  at: Date | null;
  previous: string;
  forecast: string;
  actual: string;
}

// ---- Myfxbook (RSS) -------------------------------------------------------------------------

/**
 * Myfxbook starts each title with the COUNTRY ("United States Core PCE Price Index MoM"), not the
 * currency code, so the country is mapped to a currency. Only the usual ones are listed.
 */
export const COUNTRY_CURRENCY: Record<string, string> = {
  "united states": "USD",
  "euro area": "EUR",
  eurozone: "EUR",
  germany: "EUR",
  france: "EUR",
  italy: "EUR",
  spain: "EUR",
  "united kingdom": "GBP",
  japan: "JPY",
  canada: "CAD",
  australia: "AUD",
  "new zealand": "NZD",
  switzerland: "CHF",
  china: "CNY",
};

/** The currency a Myfxbook title starts with, and the title without that country. */
export function splitMyfxbookTitle(title: string): { currency: string; name: string } {
  const lower = title.toLowerCase();
  for (const [country, currency] of Object.entries(COUNTRY_CURRENCY)) {
    if (lower.startsWith(country)) {
      return { currency, name: title.slice(country.length).trim() || title };
    }
  }
  return { currency: "", name: title };
}

/** Myfxbook marks the impact with a CSS class in the description: sprite-(no|low|medium|high)-impact. */
export function impactFromDescription(html: string): CalendarImpact {
  const match = /sprite-(no|low|medium|high)-impact/.exec(html);
  if (match === null) return "none";
  return match[1] === "no" ? "none" : (match[1] as CalendarImpact);
}

/**
 * Turns the Myfxbook RSS text into events. Each item's description is itself an HTML table (time
 * left, impact, previous, consensus, actual), so it is read a second time as HTML. Browser only
 * (needs DOMParser). Returns [] when the text is not XML.
 */
export function parseMyfxbookXml(xml: string): CalendarEvent[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  if (doc.querySelector("parsererror") !== null) return [];
  return Array.from(doc.querySelectorAll("item")).map((item) => {
    const rawTitle = item.querySelector("title")?.textContent?.trim() || "Unknown event";
    const pubDate = item.querySelector("pubDate")?.textContent?.trim() ?? "";
    const html = item.querySelector("description")?.textContent ?? "";
    const cells = Array.from(
      new DOMParser().parseFromString(html, "text/html").querySelectorAll("td"),
    ).map((td) => td.textContent?.trim() ?? "");
    const [, , previous = "", forecast = "", actual = ""] = cells;
    const at = pubDate === "" ? null : new Date(pubDate);
    const { currency, name } = splitMyfxbookTitle(rawTitle);
    return {
      id: `myfxbook|${rawTitle}|${pubDate}`,
      title: name,
      currency,
      impact: impactFromDescription(html),
      at: at !== null && !Number.isNaN(at.getTime()) ? at : null,
      previous,
      forecast,
      actual,
    };
  });
}

// ---- Forex Factory (JSON) -------------------------------------------------------------------

const FF_IMPACTS: Record<string, CalendarImpact> = { high: "high", medium: "medium", low: "low" };

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/**
 * Turns the Forex Factory weekly JSON (title, country, date, impact, forecast, previous) into
 * events. Holidays and rows it cannot read are left out. Throws when it is not a list at all.
 */
export function parseForexFactory(feed: unknown): CalendarEvent[] {
  if (!Array.isArray(feed)) throw new Error("Forex Factory sent something that is not a calendar");
  const events: CalendarEvent[] = [];
  for (const item of feed as unknown[]) {
    if (typeof item !== "object" || item === null) continue;
    const row = item as Record<string, unknown>;
    const title = text(row["title"]);
    const currency = text(row["country"]);
    const impact = FF_IMPACTS[text(row["impact"]).toLowerCase()];
    const at = new Date(text(row["date"]));
    if (title === "" || currency === "" || impact === undefined || Number.isNaN(at.getTime()))
      continue;
    events.push({
      id: `forexfactory|${title}|${currency}|${at.toISOString()}`,
      title,
      currency,
      impact,
      at,
      previous: text(row["previous"]),
      forecast: text(row["forecast"]),
      actual: text(row["actual"]),
    });
  }
  return events;
}

// ---- Reading the figures --------------------------------------------------------------------

/** A figure as a number: handles %, $, commas and K / M / B ("1.395M", "-1.54%", "$16.0B"). */
export function parseFigure(value: string): number | null {
  const cleaned = value.replace(/[,%$]/g, "").trim();
  if (cleaned === "") return null;
  const factor = /B$/i.test(cleaned)
    ? 1e9
    : /M$/i.test(cleaned)
      ? 1e6
      : /K$/i.test(cleaned)
        ? 1e3
        : 1;
  const n = parseFloat(cleaned.replace(/[BMK]$/i, ""));
  return Number.isNaN(n) ? null : n * factor;
}

/** Actual above ("up") or below ("down") the forecast; null when either is missing or they are equal. */
export function beatOrMiss(actual: string, forecast: string): "up" | "down" | null {
  const a = parseFigure(actual);
  const f = parseFigure(forecast);
  if (a === null || f === null || a === f) return null;
  return a > f ? "up" : "down";
}

export type MarketEffect = "good" | "bad" | "pending";

/** Figures where a HIGHER number is bad for the dollar (more people out of work). */
const HIGHER_IS_BAD = /unemployment|jobless|claims/i;

/**
 * A plain read of what the figure means for the dollar: above the forecast is good for USD, below
 * is bad, except for unemployment and jobless claims where it is the other way round. "pending"
 * when it is not out yet, equals the forecast, or does not read as numbers. Only for USD events.
 */
export function marketEffect(event: CalendarEvent): MarketEffect {
  if (event.currency !== "USD") return "pending";
  const result = beatOrMiss(event.actual, event.forecast);
  if (result === null) return "pending";
  const higher = result === "up";
  return higher !== HIGHER_IS_BAD.test(event.title) ? "good" : "bad";
}

// ---- Time (always Philippine time) ----------------------------------------------------------

const TIME_ZONE = "Asia/Manila";

/** The Philippine calendar day of an instant, "YYYY-MM-DD". */
export const dayKeyPHT = (date: Date): string =>
  date.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });

/** The day before / after a "YYYY-MM-DD" Philippine day (Manila has no daylight saving). */
export const shiftDayKey = (key: string, days: number): string =>
  dayKeyPHT(new Date(new Date(`${key}T12:00:00+08:00`).getTime() + days * 86_400_000));

/** "Mon, Nov 24" for a Philippine day. */
export const dayLabelPHT = (key: string): string =>
  new Date(`${key}T12:00:00+08:00`).toLocaleDateString("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
  });

/** "9:30 PM" in Philippine time, "—" when there is no time. */
export const timePHT = (date: Date | null): string =>
  date === null
    ? "—"
    : date.toLocaleTimeString("en-US", {
        timeZone: TIME_ZONE,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

/** "In 2h 5m", "In <1m" or "Passed"; "—" when there is no time. */
export function countdown(at: Date | null, now: Date): string {
  if (at === null) return "—";
  const diff = at.getTime() - now.getTime();
  if (diff <= 0) return "Passed";
  const minutes = Math.floor(diff / 60_000);
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return `In ${d}d ${h}h`;
  if (h > 0) return `In ${h}h ${m}m`;
  return m > 0 ? `In ${m}m` : "In <1m";
}

// ---- Loading --------------------------------------------------------------------------------

/**
 * The calendar of a source, through the `economic-calendar` Supabase function (the sources do not
 * allow the browser to ask them directly, and ask too often they refuse). Throws a readable error.
 */
export async function fetchCalendar(source: CalendarSource): Promise<CalendarEvent[]> {
  const base: unknown = import.meta.env["VITE_SUPABASE_URL"];
  const key: unknown = import.meta.env["VITE_SUPABASE_ANON_KEY"];
  if (typeof base !== "string" || base === "" || typeof key !== "string" || key === "") {
    throw new Error(
      "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart.",
    );
  }
  let response: Response;
  try {
    response = await fetch(`${base}/functions/v1/economic-calendar?source=${source}`, {
      headers: { apikey: key, authorization: `Bearer ${key}` },
    });
  } catch {
    throw new Error("Couldn't reach the calendar function. Is it deployed?");
  }
  if (response.status === 404) {
    throw new Error("The economic-calendar function is not deployed yet.");
  }
  if (!response.ok) throw new Error(`The calendar function answered ${response.status}`);
  return source === "myfxbook"
    ? parseMyfxbookXml(await response.text())
    : parseForexFactory(await response.json());
}

// ---- Two sources as one ---------------------------------------------------------------------

/** Words that only say how a figure is measured: they don't tell two events apart. */
const TITLE_NOISE = new Set([
  "mom",
  "yoy",
  "qoq",
  "m",
  "y",
  "q",
  "index",
  "price",
  "the",
  "of",
  "and",
]);

const titleWords = (title: string): Set<string> =>
  new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((w) => w !== "" && !TITLE_NOISE.has(w)),
  );

/** The same release listed by two sources: same currency, same minute, and (nearly) the same name. */
function sameEvent(a: CalendarEvent, b: CalendarEvent): boolean {
  if (a.at === null || b.at === null || a.currency !== b.currency) return false;
  if (Math.abs(a.at.getTime() - b.at.getTime()) > 60_000) return false;
  const wa = titleWords(a.title);
  const wb = titleWords(b.title);
  if (wa.size === 0 || wb.size === 0) return false;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared += 1;
  return shared / Math.min(wa.size, wb.size) >= 0.6;
}

/**
 * Puts the events of several sources in one list. An event that two sources both list shows once,
 * as the earlier list has it (so the source the person picked wins); an event only one source has
 * stays. Events without a time are kept as they are.
 */
export function mergeCalendars(...lists: CalendarEvent[][]): CalendarEvent[] {
  const merged: CalendarEvent[] = [];
  for (const list of lists) {
    const base = merged.length;
    for (const event of list) {
      if (!merged.slice(0, base).some((kept) => sameEvent(kept, event))) merged.push(event);
    }
  }
  return merged;
}

/** What is left of the day's high-impact news: how many in all, and the next one still to come. */
export function highImpactToday(
  events: CalendarEvent[],
  now: Date,
  currency = "USD",
): { count: number; next: CalendarEvent | null } {
  const today = dayKeyPHT(now);
  const list = events
    .filter(
      (e) =>
        e.at !== null &&
        e.impact === "high" &&
        (currency === "all" || e.currency === currency) &&
        dayKeyPHT(e.at) === today,
    )
    .sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));
  const next = list.find((e) => (e.at?.getTime() ?? 0) > now.getTime()) ?? null;
  return { count: list.length, next };
}
