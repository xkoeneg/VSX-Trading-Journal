import { TIMEFRAME_LABELS, TRADE_TIMEFRAMES, type TradeTimeframe } from "@/types/trading";

/** What a trade has written for each chart timeframe ("" = nothing). */
export type ChartNotes = Record<TradeTimeframe, string>;

export const NO_CHART_NOTES: ChartNotes = {
  result: "",
  daily: "",
  "4h": "",
  "1h": "",
  "30m": "",
  "15m": "",
  "5m": "",
  "1m": "",
};

/** Reads the notes saved in the database (a JSON object); anything unexpected counts as no note. */
export function chartNotesFromJson(value: unknown): ChartNotes {
  const source =
    typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const notes = { ...NO_CHART_NOTES };
  for (const tf of TRADE_TIMEFRAMES) {
    const note = source[tf];
    if (typeof note === "string") notes[tf] = note;
  }
  return notes;
}

/** What gets saved: only the timeframes that have a note. */
export function chartNotesToJson(notes: ChartNotes): Partial<ChartNotes> {
  const out: Partial<ChartNotes> = {};
  for (const tf of TRADE_TIMEFRAMES) if (notes[tf].trim() !== "") out[tf] = notes[tf].trim();
  return out;
}

/** The notes that are filled in, in timeframe order, with their labels. */
export const filledChartNotes = (notes: ChartNotes) =>
  TRADE_TIMEFRAMES.filter((tf) => notes[tf].trim() !== "").map((tf) => ({
    timeframe: tf,
    label: TIMEFRAME_LABELS[tf],
    note: notes[tf],
  }));
