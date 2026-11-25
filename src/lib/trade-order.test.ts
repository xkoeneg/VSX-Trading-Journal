import { describe, expect, it } from "vitest";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { sortTrades } from "@/lib/trade-order";
import type { Trade } from "@/types/trading";

const trade = (id: string, openedAt: string): Trade => ({
  id,
  accountId: "a1",
  tradeNumber: 1,
  symbol: "NQ",
  side: "Long",
  session: null,
  setups: [],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: null,
  exit: null,
  stopLoss: null,
  takeProfit: null,
  size: null,
  pnl: 0,
  risk: null,
  openedAt,
  closedAt: null,
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  lessons: null,
  emotions: [],
  reviewedAt: null,
  chartNotes: NO_CHART_NOTES,
});

const jan = trade("jan", "2026-01-05T10:00:00.000Z");
const mar = trade("mar", "2026-03-05T10:00:00.000Z");
const jun = trade("jun", "2026-06-05T10:00:00.000Z");
const ids = (list: Trade[]) => list.map((t) => t.id);

describe("sortTrades", () => {
  it("puts the latest trade first, or the very first trade first", () => {
    expect(ids(sortTrades([mar, jun, jan], "newest"))).toEqual(["jun", "mar", "jan"]);
    expect(ids(sortTrades([mar, jun, jan], "oldest"))).toEqual(["jan", "mar", "jun"]);
  });

  it("does not change the list it is given", () => {
    const list = [mar, jun, jan];
    sortTrades(list, "oldest");
    expect(ids(list)).toEqual(["mar", "jun", "jan"]);
  });
});
