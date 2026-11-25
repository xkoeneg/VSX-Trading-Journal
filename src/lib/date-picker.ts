/** A local (the user's own timezone) calendar date, with an optional time. `m` is 0–11 like `Date`. */
export interface LocalDateTime {
  y: number;
  m: number;
  d: number;
  hh: number;
  mm: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Reads "2026-10-30T13:26" (or just "2026-10-30", time 00:00). null when empty or not a real date,
 * e.g. "2026-02-31".
 */
export function parseLocalDateTime(value: string): LocalDateTime | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
  if (!match) return null;
  const [y, m, d, hh, mm] = [match[1], match[2], match[3], match[4] ?? "0", match[5] ?? "0"].map(
    Number,
  ) as [number, number, number, number, number];
  const date = new Date(y, m - 1, d, hh, mm);
  const real =
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d &&
    hh < 24 &&
    mm < 60;
  return real ? { y, m: m - 1, d, hh, mm } : null;
}

/** The other way round: "2026-10-30T13:26", or "2026-10-30" without the time. */
export function formatLocalDateTime(v: LocalDateTime, withTime = true): string {
  const day = `${v.y}-${pad(v.m + 1)}-${pad(v.d)}`;
  return withTime ? `${day}T${pad(v.hh)}:${pad(v.mm)}` : day;
}

export const localDateTimeOf = (date: Date): LocalDateTime => ({
  y: date.getFullYear(),
  m: date.getMonth(),
  d: date.getDate(),
  hh: date.getHours(),
  mm: date.getMinutes(),
});

export interface MonthCell {
  y: number;
  m: number;
  d: number;
  /** False for the days of the neighbouring months that fill the first and last week. */
  inMonth: boolean;
}

/** The 6 weeks (42 days, Sunday first) shown for a month. */
export function monthGrid(year: number, month: number): MonthCell[] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      y: day.getFullYear(),
      m: day.getMonth(),
      d: day.getDate(),
      inMonth: day.getMonth() === month,
    };
  });
}

/** Month `delta` months away: (2026, 11) + 1 → (2027, 0). */
export function shiftMonth(year: number, month: number, delta: number) {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

/** 0–23 → 1–12 + AM/PM (0 → 12 AM, 12 → 12 PM). */
export function to12Hour(hh: number) {
  return { hour: hh % 12 === 0 ? 12 : hh % 12, pm: hh >= 12 };
}

/** 1–12 + AM/PM → 0–23. */
export const from12Hour = (hour: number, pm: boolean) => (hour % 12) + (pm ? 12 : 0);

/** "Oct 30, 2026 · 1:26 PM" (or "Oct 30, 2026" without the time). */
export function formatPickerValue(v: LocalDateTime, withTime = true): string {
  const day = new Date(v.y, v.m, v.d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (!withTime) return day;
  const { hour, pm } = to12Hour(v.hh);
  return `${day} · ${hour}:${pad(v.mm)} ${pm ? "PM" : "AM"}`;
}
