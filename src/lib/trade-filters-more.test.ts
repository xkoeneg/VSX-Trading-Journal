import { describe, expect, it } from "vitest";
import {
  DEFAULT_TRADE_FILTERS,
  NO_MISTAKES,
  activeFilterCount,
  filterTrades,
  moreFilterCount,
  type TradeFilters,
} from "@/lib/trades";
import type { Trade } from "@/types/trading";

const trade = (over: Partial<Trade>) =>
  ({
    id: "t",
    symbol: "NQ",
    side: "Long",
    session: null,
    setups: [],
    confluences: [],
    mistakes: [],
    tags: [],
    emotions: [],
    pnl: 100,
    risk: null,
    rules: null,
    notes: null,
    mistakesAnalysis: null,
    lessons: null,
    chartNotes: {},
    openedAt: "2026-11-23T10:00:00.000Z",
    ...over,
  }) as unknown as Trade;

const run = (over: Partial<TradeFilters>, trades: Trade[], withShots?: Set<string>) =>
  filterTrades(trades, { ...DEFAULT_TRADE_FILTERS, ...over }, withShots).map((t) => t.id);

describe("more trade filters", () => {
  it("filters by rules status, including trades not marked yet", () => {
    const trades = [
      trade({ id: "f", rules: "followed" }),
      trade({ id: "b", rules: "broken" }),
      trade({ id: "n", rules: null }),
    ];
    expect(run({ rules: "followed" }, trades)).toEqual(["f"]);
    expect(run({ rules: "broken" }, trades)).toEqual(["b"]);
    expect(run({ rules: "unmarked" }, trades)).toEqual(["n"]);
  });

  it("filters by symbol, confluence, emotion and tag", () => {
    const trades = [
      trade({ id: "a", symbol: "GC", confluences: ["FVG"], emotions: ["Calm"], tags: ["A+"] }),
      trade({ id: "b", symbol: "NQ" }),
    ];
    expect(run({ symbol: "GC" }, trades)).toEqual(["a"]);
    expect(run({ confluence: "FVG" }, trades)).toEqual(["a"]);
    expect(run({ emotion: "Calm" }, trades)).toEqual(["a"]);
    expect(run({ tag: "A+" }, trades)).toEqual(["a"]);
  });

  it("filters by a mistake, or by no mistakes at all", () => {
    const trades = [trade({ id: "m", mistakes: ["FOMO"] }), trade({ id: "c" })];
    expect(run({ mistake: "FOMO" }, trades)).toEqual(["m"]);
    expect(run({ mistake: NO_MISTAKES }, trades)).toEqual(["c"]);
  });

  it("filters by P&L limits", () => {
    const trades = [
      trade({ id: "a", pnl: -50 }),
      trade({ id: "b", pnl: 20 }),
      trade({ id: "c", pnl: 300 }),
    ];
    expect(run({ pnlMin: "0" }, trades)).toEqual(["b", "c"]);
    expect(run({ pnlMin: "-100", pnlMax: "50" }, trades)).toEqual(["a", "b"]);
  });

  it("filters by R limits and drops trades without a risk", () => {
    const trades = [
      trade({ id: "a", pnl: 200, risk: 100 }),
      trade({ id: "b", pnl: 50, risk: 100 }),
      trade({ id: "c", pnl: 500, risk: null }),
    ];
    expect(run({ rMin: "1" }, trades)).toEqual(["a"]);
    expect(run({ rMax: "1" }, trades)).toEqual(["b"]);
  });

  it("ignores text that is not a number", () => {
    const trades = [trade({ id: "a" })];
    expect(run({ pnlMin: "abc" }, trades)).toEqual(["a"]);
    expect(activeFilterCount({ ...DEFAULT_TRADE_FILTERS, pnlMin: "abc" })).toBe(0);
  });

  it("filters by the weekday the trade was opened on", () => {
    const opened = new Date(2026, 10, 23, 12).toISOString(); // a Monday, local time
    const trades = [trade({ id: "mon", openedAt: opened })];
    expect(run({ day: "1" }, trades)).toEqual(["mon"]);
    expect(run({ day: "2" }, trades)).toEqual([]);
  });

  it("filters by having chart pictures, only when it knows which trades have them", () => {
    const trades = [trade({ id: "a" }), trade({ id: "b" })];
    expect(run({ screenshots: "with" }, trades, new Set(["a"]))).toEqual(["a"]);
    expect(run({ screenshots: "without" }, trades, new Set(["a"]))).toEqual(["b"]);
    expect(run({ screenshots: "with" }, trades)).toEqual(["a", "b"]);
  });

  it("counts the more-filters separately", () => {
    const f = { ...DEFAULT_TRADE_FILTERS, rules: "broken" as const, pnlMin: "1", pnlMax: "9" };
    expect(moreFilterCount(f)).toBe(1);
    expect(activeFilterCount(f)).toBe(2);
  });
});
