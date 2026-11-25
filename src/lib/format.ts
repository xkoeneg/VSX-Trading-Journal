const MINUS = "−";

/** $1,240 · +$1,240 (showSign) · −$320 · $4,943.36 (decimals: 2) */
export function formatUsd(
  value: number,
  { showSign = false, decimals = 0 }: { showSign?: boolean; decimals?: number } = {},
) {
  const sign = value < 0 ? MINUS : showSign && value > 0 ? "+" : "";
  const amount = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}$${amount}`;
}

/** Short money for tight spaces: 950 → "$950" · 1234 → "$1.2K" · −12500 → "−$12.5K" */
export function formatUsdCompact(value: number, { showSign = false }: { showSign?: boolean } = {}) {
  const sign = value < 0 ? MINUS : showSign && value > 0 ? "+" : "";
  const amount = Math.abs(value).toLocaleString("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  return `${sign}$${amount}`;
}

/** 4.82 → "4.82%" (sign is NOT included; pair with an arrow/color). */
export function formatPercent(value: number, digits = 2) {
  return `${Math.abs(value).toFixed(digits)}%`;
}

/** 2.4 → "+2.4R" · -1 → "-1R" */
export function formatR(value: number) {
  return `${value > 0 ? "+" : ""}${value}R`;
}

/** Plain ratio: 2.3145 → "2.31" (profit factor, R ratio). */
export function formatRatio(value: number, digits = 2) {
  return value.toFixed(digits);
}

/** 12-hour clock text: "9:42 PM" · "12:05 AM". Built by hand so it is the same in every browser. */
function clock12(d: Date) {
  const h = d.getHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Today 9:42 AM" · "Yesterday 3:10 PM" · "Oct 16" — for a trade's `openedAt`. */
export function formatTradeTime(iso: string, now = new Date()) {
  const d = new Date(iso);
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  const time = clock12(d);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Value for an `<input type="datetime-local">` in the user's own timezone. */
export function toDateTimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "Sep 22" · "Sep 22, 2025" (the year only when it is not the current one). */
export function formatTradeDate(iso: string, now = new Date()) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** "9:42 AM" — the time of day of a trade's `openedAt`. */
export function formatTradeClock(iso: string) {
  return clock12(new Date(iso));
}

/** 512 → "512 B" · 186368 → "182 KB" · 3565158 → "3.4 MB" */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
