import { describe, expect, it } from "vitest";
import { nextTradeNumber, tradePositions, tradeR, tradeStats } from "@/lib/trades";
import type { Trade } from "@/types/trading";

const trade = (over: Partial<Trade> = {}) =>
  ({ id: "t", tradeNumber: 1, pnl: 100, risk: null, rules: null, ...over }) as Trade;

describe("tradeR", () => {
  it("is P&L divided by the risk", () => {
    expect(tradeR(trade({ pnl: 300, risk: 100 }))).toBe(3);
    expect(tradeR(trade({ pnl: -50, risk: 100 }))).toBe(-0.5);
  });

  it("is null without a positive risk", () => {
    expect(tradeR(trade({ risk: null }))).toBeNull();
    expect(tradeR(trade({ risk: 0 }))).toBeNull();
  });
});

describe("tradePositions", () => {
  it("numbers every trade by its date, oldest = 1, whatever the account", () => {
    const trades = [
      trade({ id: "c", accountId: "b", openedAt: "2026-03-03T10:00:00.000Z" }),
      trade({ id: "b", accountId: "a", openedAt: "2026-02-02T10:00:00.000Z" }),
      trade({ id: "a", accountId: "b", openedAt: "2026-01-01T10:00:00.000Z" }),
    ];
    const positions = tradePositions(trades);
    expect([positions.get("a"), positions.get("b"), positions.get("c")]).toEqual([1, 2, 3]);
  });

  it("does not use the number saved with the trade", () => {
    const trades = [
      trade({ id: "x", tradeNumber: 3, accountId: "a", openedAt: "2026-02-01T10:00:00.000Z" }),
      trade({ id: "y", tradeNumber: 3, accountId: "b", openedAt: "2026-01-01T10:00:00.000Z" }),
    ];
    const positions = tradePositions(trades);
    expect(positions.get("y")).toBe(1);
    expect(positions.get("x")).toBe(2);
  });

  it("keeps the journal's order for trades at the same time (the list is newest first)", () => {
    const at = "2026-01-01T10:00:00.000Z";
    const positions = tradePositions([
      trade({ id: "second", openedAt: at }),
      trade({ id: "first", openedAt: at }),
    ]);
    expect(positions.get("first")).toBe(1);
    expect(positions.get("second")).toBe(2);
  });
});

describe("nextTradeNumber", () => {
  const trades = [
    trade({ id: "b", accountId: "a1", tradeNumber: 12 }),
    trade({ id: "a", accountId: "a1", tradeNumber: 5 }),
    trade({ id: "c", accountId: "a2", tradeNumber: 2 }),
  ];

  it("is one more than the highest number of that account", () => {
    expect(nextTradeNumber(trades, "a1")).toBe(13);
    expect(nextTradeNumber(trades, "a2")).toBe(3);
  });

  it("starts at 1 for an account without trades", () => {
    expect(nextTradeNumber(trades, "a3")).toBe(1);
    expect(nextTradeNumber([], "a1")).toBe(1);
  });
});

describe("discipline rate", () => {
  it("counts only trades whose rules were reviewed", () => {
    const stats = tradeStats([
      trade({ rules: "followed" }),
      trade({ rules: "followed" }),
      trade({ rules: "broken" }),
      trade({ rules: null }),
    ]);
    expect(stats.disciplineRate).toBeCloseTo(66.67, 1);
  });

  it("is 0 when nothing was reviewed", () => {
    expect(tradeStats([trade()]).disciplineRate).toBe(0);
  });
});
