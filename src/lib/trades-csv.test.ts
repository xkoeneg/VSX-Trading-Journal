import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { describe, expect, it } from "vitest";
import { tradesToCsv } from "@/lib/trades-csv";
import type { Account } from "@/types/account";
import type { Trade } from "@/types/trading";

const account = { id: "a1", name: "Main" } as Account;
const trade = {
  id: "t1",
  accountId: "a1",
  tradeNumber: 7,
  symbol: "NQ",
  side: "Long",
  session: "NY",
  setups: ["ORB", "Reversal"],
  confluences: ["FVG"],
  mistakes: [],
  tags: [],
  entry: null,
  exit: null,
  stopLoss: null,
  takeProfit: 17100,
  size: null,
  pnl: 300,
  risk: 100,
  openedAt: new Date(2026, 9, 5, 10, 30).toISOString(),
  closedAt: null,
  notes: null,
  rules: "broken",
  mistakesAnalysis: null,
  emotions: [],
  reviewedAt: null,
  lessons: "Wait",
  chartNotes: NO_CHART_NOTES,
} as Trade;

describe("tradesToCsv", () => {
  it("writes one header row and one row per trade", () => {
    const lines = tradesToCsv([trade], [account]).trim().split(/\r?\n/);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("Risk");
    expect(lines[0]).toContain("Rules");
  });

  it("includes the trade #, the derived R and the rules label", () => {
    const row = tradesToCsv([trade], [account]).trim().split(/\r?\n/)[1] ?? "";
    expect(row.startsWith("7,2026-10-05 10:30")).toBe(true);
    expect(row).toContain("ORB; Reversal");
    expect(row).toContain(",100,3,Broken,");
  });

  it("adds the chart notes, one line per timeframe that has one", () => {
    const withNotes = {
      ...trade,
      chartNotes: { ...NO_CHART_NOTES, daily: "Bias up", "5m": "Entry" },
    };
    const csv = tradesToCsv([withNotes], [account]);
    expect(csv).toContain("Chart notes");
    expect(csv).toContain("Daily: Bias up");
    expect(csv).toContain("5M: Entry");
  });
});
