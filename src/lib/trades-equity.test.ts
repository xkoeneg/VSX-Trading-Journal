import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { describe, expect, it } from "vitest";
import { tradeEquityCurve } from "@/lib/trades";
import type { Trade } from "@/types/trading";

let seq = 0;
function trade(pnl: number, openedAt: Date, tradeNumber = seq + 1): Trade {
  seq += 1;
  return {
    id: `t${seq}`,
    accountId: "acc",
    tradeNumber,
    symbol: "NQ",
    side: "Long",
    session: null,
    setups: [],
    confluences: [],
    mistakes: [],
    tags: [],
    entry: 100,
    exit: null,
    stopLoss: null,
    takeProfit: null,
    size: 1,
    pnl,
    risk: null,
    openedAt: openedAt.toISOString(),
    closedAt: null,
    notes: null,
    rules: "followed",
    mistakesAnalysis: null,
    lessons: null,
    emotions: [],
    reviewedAt: null,
    chartNotes: NO_CHART_NOTES,
  };
}

// Newest first, like the app. All in August / early September: far from "today".
const jul = trade(-30, new Date(2026, 6, 1, 10));
const aug3 = trade(100, new Date(2026, 7, 3, 10));
const aug20 = trade(-40, new Date(2026, 7, 20, 10));
const aug28 = trade(60, new Date(2026, 7, 28, 10));
const trades = [aug28, aug20, aug3, jul];

describe("tradeEquityCurve", () => {
  it("is empty without trades", () => {
    const curve = tradeEquityCurve([], 5000);
    expect(curve.points).toEqual([]);
    expect(curve.span).toBeNull();
  });

  it("has one point per trade plus the start, oldest first, numbered by position", () => {
    const { points, pnl } = tradeEquityCurve(trades, 5000);
    expect(points.map((p) => p.equity)).toEqual([5000, 4970, 5070, 5030, 5090]);
    expect(points.map((p) => p.tradeNumber)).toEqual([null, 1, 2, 3, 4]);
    expect(points[0]?.date).toBe("Start");
    expect(points[4]?.pnl).toBe(60);
    expect(pnl).toBe(90);
  });

  it("shows only the last N trades; older ones just move the starting equity", () => {
    const last2 = tradeEquityCurve(trades, 5000, 2);
    expect(last2.points.map((p) => p.equity)).toEqual([5070, 5030, 5090]);
    expect(last2.points.map((p) => p.tradeNumber)).toEqual([null, 3, 4]);
    expect(last2.pnl).toBe(20);
    expect(last2.pct).toBeCloseTo((20 / 5070) * 100);
    expect(last2.span).toBe("Aug 20 – Aug 28, 2026");
  });

  it("shows everything when N is bigger than the journal", () => {
    const all = tradeEquityCurve(trades, 5000, 50);
    expect(all.points).toHaveLength(5);
    expect(all.pnl).toBe(90);
    expect(all.span).toBe("Jul 1 – Aug 28, 2026");
  });

  it("names a single day once", () => {
    expect(tradeEquityCurve([aug28], 5000).span).toBe("Aug 28, 2026");
  });

  it("numbers the points by position, not by the number saved on each trade", () => {
    const a = trade(10, new Date(2026, 7, 1, 9), 3);
    const b = { ...trade(20, new Date(2026, 7, 2, 9), 3), accountId: "other" };
    const { points } = tradeEquityCurve([b, a], 1000);
    expect(points.map((p) => p.tradeNumber)).toEqual([null, 1, 2]);
  });

  it("keeps the journal order for trades at the same time", () => {
    const when = new Date(2026, 7, 5, 9);
    const later = trade(10, when, 2);
    const earlier = trade(20, when, 1); // listed after `later` → older
    const { points } = tradeEquityCurve([later, earlier], 1000);
    expect(points.map((p) => p.pnl)).toEqual([null, 20, 10]);
    expect(points.map((p) => p.tradeNumber)).toEqual([null, 1, 2]);
  });
});
