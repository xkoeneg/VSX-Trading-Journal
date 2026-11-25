import { isReviewed, type DayStatus } from "@/lib/discipline";
import type { Trade } from "@/types/trading";

/** The look of a day box / calendar cell per status (theme tokens only). A day without trades is a plain `surface-inset`. */
export const DAY_STATUS_CLASS: Record<DayStatus, string> = {
  clean: "border border-profit/30 bg-profit/15 text-profit",
  broken: "border border-loss/30 bg-loss/15 text-loss",
  pending: "border border-chart-3/30 bg-chart-3/15 text-chart-3",
};

export const DAY_STATUS_LABEL: Record<DayStatus, string> = {
  clean: "100% followed",
  broken: "Rule broken",
  pending: "Pending review",
};
/** One trade's own state, in the same three colours as the days. */
export const tradeStatus = (t: Trade): DayStatus =>
  !isReviewed(t) ? "pending" : t.rules === "broken" ? "broken" : "clean";

/** "November 10, 2026" from a "YYYY-MM-DD" day. */
export const longDate = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
