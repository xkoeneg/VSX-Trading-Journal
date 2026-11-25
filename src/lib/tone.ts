import type { MetricTone } from "@/types/trading";

/**
 * Profit/loss color helpers. Always use these (or the `text-profit` /
 * `text-loss` / `bg-profit/10` tokens) — never hard-code green or red.
 */
export const toneText = (positive: boolean) => (positive ? "text-profit" : "text-loss");

export const toneTint = (positive: boolean) =>
  positive ? "bg-profit/10 text-profit" : "bg-loss/10 text-loss";

/** Progress-bar fill for a KPI tone: green / yellow / red, or the plain accent when there is no verdict. */
const BAR: Record<MetricTone, string> = {
  good: "bg-profit",
  warn: "bg-chart-3",
  bad: "bg-loss",
  neutral: "bg-primary",
};

export const toneBar = (tone: MetricTone) => BAR[tone];
