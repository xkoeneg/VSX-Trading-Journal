import { describe, expect, it } from "vitest";
import {
  chartNotesFromJson,
  chartNotesToJson,
  filledChartNotes,
  NO_CHART_NOTES,
} from "@/lib/chart-notes";

describe("chart notes", () => {
  it("reads saved notes and treats anything odd as empty", () => {
    expect(chartNotesFromJson({ daily: "Bias up", "4h": 5, nope: "x" })).toEqual({
      ...NO_CHART_NOTES,
      daily: "Bias up",
    });
    expect(chartNotesFromJson(null)).toEqual(NO_CHART_NOTES);
    expect(chartNotesFromJson("text")).toEqual(NO_CHART_NOTES);
  });

  it("saves only the timeframes that have a note, trimmed", () => {
    expect(chartNotesToJson({ ...NO_CHART_NOTES, "1h": "  Sweep  ", "5m": "   " })).toEqual({
      "1h": "Sweep",
    });
  });

  it("lists filled notes in timeframe order with labels", () => {
    const notes = { ...NO_CHART_NOTES, "5m": "Entry", result: "Hit TP", daily: " " };
    expect(filledChartNotes(notes)).toEqual([
      { timeframe: "result", label: "Execution/Result", note: "Hit TP" },
      { timeframe: "5m", label: "5M", note: "Entry" },
    ]);
  });
});
