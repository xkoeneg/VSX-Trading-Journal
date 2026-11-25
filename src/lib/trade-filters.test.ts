import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TRADE_FILTERS,
  activeFilterCount,
  dateToDay,
  dayToDate,
  filterTrades,
  hasActiveFilters,
  tradePositions,
  tradeSessions,
  tradeSetups,
} from "@/lib/trades";
import type { Trade } from "@/types/trading";

function trade(id: string, overrides: Partial<Trade> = {}): Trade {
  return {
    id,
    accountId: "a1",
    tradeNumber: 1,
    symbol: "NQ",
    side: "Long",
    session: "NY",
    setups: ["ORB Breakout"],
    confluences: [],
    mistakes: [],
    tags: [],
    entry: 100,
    exit: 110,
    stopLoss: null,
    takeProfit: null,
    size: 1,
    pnl: 100,
    risk: 100,
    openedAt: new Date(2026, 9, 5, 10, 0).toISOString(),
    closedAt: null,
    notes: null,
    rules: "followed",
    mistakesAnalysis: null,
    lessons: null,
    emotions: [],
    reviewedAt: null,
    chartNotes: NO_CHART_NOTES,
    ...overrides,
  };
}

const at = (month: number, day: number, hour = 10) =>
  new Date(2026, month, day, hour, 0).toISOString();

const TRADES: Trade[] = [
  trade("t3", {
    tradeNumber: 3,
    symbol: "EURUSD",
    side: "Short",
    session: "London",
    setups: ["Reversal"],
    pnl: -50,
    openedAt: at(9, 20),
  }),
  trade("t2", {
    tradeNumber: 2,
    symbol: "NQ",
    pnl: 0,
    setups: [],
    session: null,
    notes: "Chased the entry",
    openedAt: at(9, 10),
  }),
  trade("t1", { symbol: "ES", openedAt: at(9, 1, 23) }),
];

const ids = (list: Trade[]) => list.map((t) => t.id);

describe("filterTrades", () => {
  it("returns the same list when nothing is active", () => {
    expect(filterTrades(TRADES, DEFAULT_TRADE_FILTERS)).toBe(TRADES);
    expect(hasActiveFilters(DEFAULT_TRADE_FILTERS)).toBe(false);
  });

  it("searches symbol, setup and notes, case-insensitively, all words must match", () => {
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, query: "eur" }))).toEqual(["t3"]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, query: "REVERSAL" }))).toEqual([
      "t3",
    ]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, query: "chased" }))).toEqual([
      "t2",
    ]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, query: "nq chased" }))).toEqual([
      "t2",
    ]);
    expect(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, query: "nq reversal" })).toEqual([]);
  });

  it("also searches confluences, mistakes and what was written after the trade", () => {
    const list = [
      trade("c1", { confluences: ["Liquidity sweep"] }),
      trade("c2", { mistakes: ["FOMO"], lessons: "Wait for the retest" }),
      trade("c3", { mistakesAnalysis: "Moved my stop" }),
    ];
    const find = (query: string) => ids(filterTrades(list, { ...DEFAULT_TRADE_FILTERS, query }));
    expect(find("sweep")).toEqual(["c1"]);
    expect(find("fomo")).toEqual(["c2"]);
    expect(find("retest")).toEqual(["c2"]);
    expect(find("moved stop")).toEqual(["c3"]);
  });

  it("filters by side, outcome, setup and session", () => {
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, side: "Short" }))).toEqual(["t3"]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, outcome: "Win" }))).toEqual(["t1"]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, outcome: "Loss" }))).toEqual([
      "t3",
    ]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, outcome: "BE" }))).toEqual(["t2"]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, setup: "ORB Breakout" }))).toEqual([
      "t1",
    ]);
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, session: "London" }))).toEqual([
      "t3",
    ]);
  });

  it("filters by an inclusive local date range, with open ends", () => {
    const from = dateToDay(new Date(2026, 9, 1));
    const to = dateToDay(new Date(2026, 9, 10));
    // t1 is at 23:00 on the 1st, t2 at 10:00 on the 10th: both inside, edges included.
    expect(ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, from, to }))).toEqual(["t2", "t1"]);
    expect(
      ids(
        filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, from: dateToDay(new Date(2026, 9, 11)) }),
      ),
    ).toEqual(["t3"]);
    expect(
      ids(filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, to: dateToDay(new Date(2026, 9, 1)) })),
    ).toEqual(["t1"]);
  });

  it("combines filters and keeps the newest-first order", () => {
    const out = filterTrades(TRADES, { ...DEFAULT_TRADE_FILTERS, side: "Long", query: "nq" });
    expect(ids(out)).toEqual(["t2"]);
  });
});

describe("filter helpers", () => {
  it("counts active filters without the search text", () => {
    expect(activeFilterCount({ ...DEFAULT_TRADE_FILTERS, query: "nq" })).toBe(0);
    expect(hasActiveFilters({ ...DEFAULT_TRADE_FILTERS, query: "nq" })).toBe(true);
    expect(
      activeFilterCount({
        ...DEFAULT_TRADE_FILTERS,
        side: "Long",
        from: "2026-10-01",
        to: "2026-10-05",
      }),
    ).toBe(2);
  });

  it("round-trips a day string", () => {
    expect(dateToDay(dayToDate("2026-10-05"))).toBe("2026-10-05");
  });

  it("lists distinct, sorted setups and sessions", () => {
    expect(tradeSetups(TRADES)).toEqual(["ORB Breakout", "Reversal"]);
    expect(tradeSessions(TRADES)).toEqual(["London", "NY"]);
  });

  it("numbers the trades by date, oldest first", () => {
    const positions = tradePositions(TRADES);
    expect(positions.get("t1")).toBe(1);
    expect(positions.get("t2")).toBe(2);
    expect(positions.get("t3")).toBe(3);
  });
});
