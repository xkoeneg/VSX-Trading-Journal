/**
 * An MT4/MT5 report has no timezone: its times are the clock of the BROKER'S server. This turns
 * such a clock time into the real moment it happened, so it shows in the user's own time
 * (a 16:30 report time on a GMT+3 server is 9:30 PM in the Philippines).
 *
 * `number` = a server that never changes (GMT+3 → 3). `"auto"` = the usual MT5 server that follows
 * US daylight saving: GMT+2 in winter, GMT+3 in summer.
 */
export type BrokerOffset = number | "auto";

/** The server most of this journal's reports come from. */
export const DEFAULT_BROKER_OFFSET: BrokerOffset = 3;

export const BROKER_OFFSET_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "0", label: "GMT+0" },
  { value: "1", label: "GMT+1" },
  { value: "2", label: "GMT+2" },
  { value: "3", label: "GMT+3" },
  { value: "4", label: "GMT+4" },
  { value: "auto", label: "GMT+2 / +3 (summer time)" },
];

/** Reads a saved or picked value; anything unexpected gives the default. */
export function parseBrokerOffset(value: unknown): BrokerOffset {
  if (value === "auto") return "auto";
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isInteger(n) && n >= -12 && n <= 14 ? n : DEFAULT_BROKER_OFFSET;
}

/** The day of the month of the `nth` Sunday of a month (month is 1–12). */
function sundayOf(year: number, month: number, nth: number) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((7 - firstWeekday) % 7) + (nth - 1) * 7;
}

/** US daylight saving (2nd Sunday of March → 1st Sunday of November), judged by the date alone. */
export function usSummerTime(year: number, month: number, day: number) {
  const date = month * 100 + day;
  return date >= 300 + sundayOf(year, 3, 2) && date < 1100 + sundayOf(year, 11, 1);
}

export interface BrokerClock {
  y: number;
  /** 1–12. */
  m: number;
  d: number;
  hh: number;
  mm: number;
  ss: number;
}

/** A broker clock time → ISO 8601 (UTC), the real moment. null when it isn't a real date and time. */
export function brokerClockToIso(c: BrokerClock, offset: BrokerOffset): string | null {
  const clock = Date.UTC(c.y, c.m - 1, c.d, c.hh, c.mm, c.ss);
  const back = new Date(clock);
  const real =
    back.getUTCFullYear() === c.y &&
    back.getUTCMonth() === c.m - 1 &&
    back.getUTCDate() === c.d &&
    back.getUTCHours() === c.hh &&
    back.getUTCMinutes() === c.mm &&
    back.getUTCSeconds() === c.ss;
  if (!real) return null;
  const hours = offset === "auto" ? (usSummerTime(c.y, c.m, c.d) ? 3 : 2) : offset;
  return new Date(clock - hours * 3_600_000).toISOString();
}
