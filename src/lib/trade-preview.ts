/** "3 mins" · "1 hr 5 mins" · "2 days 3 hrs"; null when the trade has no (valid) end time. */
export function tradeDuration(startIso: string, endIso: string | null): string | null {
  if (endIso === null) return null;
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const mins = Math.round(ms / 60_000);
  if (mins < 1) return "Under 1 min";
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (mins < 60) return plural(mins, "min");
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    const rest = mins % 60;
    return rest === 0 ? plural(hours, "hr") : `${plural(hours, "hr")} ${plural(rest, "min")}`;
  }
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours === 0
    ? plural(days, "day")
    : `${plural(days, "day")} ${plural(restHours, "hr")}`;
}

/** Distance between two prices in whole points, rounded (2.88 → "3"), or null when either is missing. */
export function pointsBetween(a: number | null, b: number | null): string | null {
  if (a === null || b === null) return null;
  return String(Math.round(Math.abs(a - b)));
}
