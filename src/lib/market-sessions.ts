import type {
  MarketSessionDef,
  PHTWindow,
  PublicHoliday,
  SessionCountry,
  SessionStatus,
} from "@/types/notices";

/*
 * Market sessions. Every window is written in PHT minutes since midnight and ported 1:1 from the
 * old journal (constants/marketSessions.ts). Change the hours here only.
 */

export const MARKET_SESSIONS: readonly MarketSessionDef[] = [
  {
    key: "tokyo",
    name: "Tokyo / Asian Session",
    cityLabel: "Tokyo",
    clockTimeZone: "Asia/Tokyo",
    dstTimeZone: null,
    country: "JP",
    summerWindow: { openMin: 8 * 60, closeMin: 14 * 60 }, // 8:00 AM - 2:00 PM PHT
    winterWindow: { openMin: 8 * 60, closeMin: 14 * 60 },
    killzoneWindow: { openMin: 8 * 60, closeMin: 10 * 60 }, // 8:00 - 10:00 AM PHT
    killzoneBadgeLabel: "ASIAN KILLZONE",
  },
  {
    key: "london",
    name: "London Session",
    cityLabel: "London",
    clockTimeZone: "Europe/London",
    dstTimeZone: "Europe/London",
    country: "GB",
    summerWindow: { openMin: 15 * 60, closeMin: 23 * 60 + 30 }, // 3:00 PM - 11:30 PM PHT (BST)
    winterWindow: { openMin: 16 * 60, closeMin: 24 * 60 + 30 }, // 4:00 PM - 12:30 AM PHT (GMT)
    killzoneWindow: { openMin: 15 * 60, closeMin: 17 * 60 }, // 3:00 - 5:00 PM PHT
    killzoneBadgeLabel: "LONDON KILLZONE",
  },
  {
    key: "newyork",
    name: "New York Session",
    cityLabel: "New York",
    clockTimeZone: "America/New_York",
    dstTimeZone: "America/New_York",
    country: "US",
    summerWindow: { openMin: 21 * 60 + 30, closeMin: 24 * 60 + 4 * 60 }, // 9:30 PM - 4:00 AM PHT (EDT)
    winterWindow: { openMin: 22 * 60 + 30, closeMin: 24 * 60 + 5 * 60 }, // 10:30 PM - 5:00 AM PHT (EST)
    killzoneWindow: { openMin: 20 * 60, closeMin: 23 * 60 }, // 8:00 - 11:00 PM PHT
    killzoneBadgeLabel: "NY KILLZONE",
  },
];

const PHT = "Asia/Manila";

type Parts = Record<string, string>;
const partsOf = (opts: Intl.DateTimeFormatOptions, date: Date): Parts =>
  new Intl.DateTimeFormat("en-US", opts).formatToParts(date).reduce<Parts>((acc, p) => {
    if (p.type !== "literal") acc[p.type] = p.value;
    return acc;
  }, {});

/** Minutes the zone is ahead of UTC at this moment (whole minutes: real offsets always are). */
export function getTimeZoneOffsetMinutes(timeZone: string, date: Date): number {
  const raw = partsOf(
    {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    },
    date,
  );
  // Some environments report midnight as "24".
  const hour = raw["hour"] === "24" ? 0 : Number(raw["hour"]);
  const asUTC = Date.UTC(
    Number(raw["year"]),
    Number(raw["month"]) - 1,
    Number(raw["day"]),
    hour,
    Number(raw["minute"]),
    Number(raw["second"]),
  );
  // Rounded: Intl only resolves whole seconds, `date` still carries milliseconds. Without this the
  // offset comes out as -240.006 and the DST check below fails, so summer would show winter hours.
  return Math.round((asUTC - date.getTime()) / 60000);
}

/** True while the zone observes DST: its offset equals the larger of its Jan 1 / Jul 1 offsets. */
export function isObservingDST(timeZone: string, date: Date): boolean {
  const year = date.getUTCFullYear();
  const jan = getTimeZoneOffsetMinutes(timeZone, new Date(Date.UTC(year, 0, 1)));
  const jul = getTimeZoneOffsetMinutes(timeZone, new Date(Date.UTC(year, 6, 1)));
  if (jan === jul) return false;
  return getTimeZoneOffsetMinutes(timeZone, date) === Math.max(jan, jul);
}

/** Minutes since midnight on the zone's wall clock. */
export function getMinutesSinceMidnight(timeZone: string, date: Date): number {
  const raw = partsOf({ timeZone, hour12: false, hour: "2-digit", minute: "2-digit" }, date);
  const hour = raw["hour"] === "24" ? 0 : Number(raw["hour"]);
  return hour * 60 + Number(raw["minute"]);
}

/** Inside [openMin, closeMin), also when the window crosses midnight and `nowMin` is after midnight. */
export const isWithinPHTWindow = (nowMin: number, win: PHTWindow): boolean =>
  (nowMin >= win.openMin && nowMin < win.closeMin) ||
  (nowMin + 1440 >= win.openMin && nowMin + 1440 < win.closeMin);

export function formatPHTClockLabel(hour: number, minute: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function formatPHTWindowLabel(win: PHTWindow): string {
  const open = formatPHTClockLabel(Math.floor((win.openMin % 1440) / 60), win.openMin % 60);
  const close = formatPHTClockLabel(Math.floor((win.closeMin % 1440) / 60), win.closeMin % 60);
  return `${open} – ${close} PHT`;
}

const WEEKDAY: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** The calendar date ("YYYY-MM-DD") and weekday (0 = Sunday) it is in `timeZone` at `date`. */
export function localDateAndWeekday(
  timeZone: string,
  date: Date,
): { dateStr: string; weekday: number } {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) => p.find((x) => x.type === type)?.value ?? "";
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: WEEKDAY[get("weekday")] ?? date.getDay(),
  };
}

/** The 12-hour live clock of a zone with a zero-padded hour ("02:27:28 PM"), so the digits stay aligned. */
export const clockLabel = (timeZone: string, date: Date): string =>
  date
    .toLocaleTimeString("en-US", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })
    .replace(/^(\d):/, "0$1:");

/** Minutes until the session next opens, skipping the session city's weekends and public holidays. */
function minutesToNextOpen(
  def: MarketSessionDef,
  now: Date,
  window: PHTWindow,
  holidays: Partial<Record<SessionCountry, readonly PublicHoliday[]>>,
): number | null {
  const [y = 0, m = 1, d = 1] = localDateAndWeekday(PHT, now).dateStr.split("-").map(Number);
  const closedDays = holidays[def.country] ?? [];
  for (let k = 0; k < 10; k++) {
    // The opening of PHT day + k (PHT is UTC+8 all year, so this needs no daylight saving).
    const start = Date.UTC(y, m - 1, d + k) + window.openMin * 60_000 - 8 * 3_600_000;
    if (start <= now.getTime()) continue;
    const local = localDateAndWeekday(def.clockTimeZone, new Date(start));
    if (local.weekday === 0 || local.weekday === 6) continue;
    if (closedDays.some((h) => h.date === local.dateStr)) continue;
    return (start - now.getTime()) / 60_000;
  }
  return null;
}

/**
 * Where one session stands right now. Every window is one day of the session's OWN city (Tokyo,
 * London, New York), so weekend and holiday are judged on that city's calendar, not on the PHT one:
 * at 3 AM Monday in Manila it is still Sunday in New York and London, and both are closed. Order:
 * weekend, then holiday, then open / closed. The countdown is to the close while open, and
 * otherwise to the next real opening (it skips weekends and holidays).
 */
export function sessionStatus(
  def: MarketSessionDef,
  now: Date,
  holidays: Partial<Record<SessionCountry, readonly PublicHoliday[]>>,
): SessionStatus {
  const inDST = def.dstTimeZone ? isObservingDST(def.dstTimeZone, now) : false;
  const window = def.dstTimeZone && !inDST ? def.winterWindow : def.summerWindow;
  const nowMin = getMinutesSinceMidnight(PHT, now);
  const { weekday, dateStr } = localDateAndWeekday(def.clockTimeZone, now);
  const holiday = (holidays[def.country] ?? []).find((h) => h.date === dateStr) ?? null;
  const kind =
    weekday === 0 || weekday === 6
      ? "weekend"
      : holiday
        ? "holiday"
        : isWithinPHTWindow(nowMin, window)
          ? "open"
          : "closed";

  // Minutes (with the running seconds) since PHT midnight, so the bar and countdown move smoothly.
  const nowExact = nowMin + now.getUTCSeconds() / 60;
  let progress = 0;
  let minutesLeft: number | null;
  if (kind === "open") {
    const n = nowMin >= window.openMin && nowMin < window.closeMin ? nowExact : nowExact + 1440;
    progress = Math.min(
      100,
      Math.max(0, ((n - window.openMin) / (window.closeMin - window.openMin)) * 100),
    );
    minutesLeft = window.closeMin - n;
  } else {
    minutesLeft = minutesToNextOpen(def, now, window, holidays);
  }
  return {
    kind,
    inDST,
    window,
    inKillzone: kind === "open" && isWithinPHTWindow(nowMin, def.killzoneWindow),
    holiday,
    progress,
    minutesLeft,
  };
}

/** 130 → "2h 10m" · 40 → "40m" · 1620 → "1d 3h". */
export function formatLeft(minutes: number): string {
  const total = Math.max(0, Math.floor(minutes));
  if (total >= 1440) return `${Math.floor(total / 1440)}d ${Math.floor((total % 1440) / 60)}h`;
  const h = Math.floor(total / 60);
  return h > 0 ? `${h}h ${total % 60}m` : `${total}m`;
}
