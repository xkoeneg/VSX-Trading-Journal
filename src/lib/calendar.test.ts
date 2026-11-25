import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { describe, expect, it } from "vitest";
import {
  buildMonth,
  currentMonth,
  lastTradeMonth,
  monthLabel,
  monthSummary,
  monthTrades,
  resultsByDay,
  shiftMonth,
} from "@/lib/calendar";
import type { Trade } from "@/types/trading";

/** A trade opened at local noon on the given day (month is 0–11). */
function trade(
  year: number,
  month: number,
  day: number,
  pnl: number,
  id = `${year}${month}${day}${pnl}`,
): Trade {
  return {
    id,
    accountId: "acc",
    tradeNumber: 1,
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
    openedAt: new Date(year, month, day, 12).toISOString(),
    closedAt: null,
    notes: null,
    rules: "followed",
    mistakesAnalysis: null,
    emotions: [],
    reviewedAt: null,
    lessons: null,
    chartNotes: NO_CHART_NOTES,
  };
}

const OCT = { year: 2026, month: 9 };

describe("month helpers", () => {
  it("shifts across year ends", () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
  });

  it("labels and reads the current month", () => {
    expect(monthLabel(OCT)).toBe("October 2026");
    expect(currentMonth(new Date(2026, 9, 29))).toEqual(OCT);
  });
});

describe("lastTradeMonth", () => {
  it("is the month of the most recent trade, whatever the list order", () => {
    const trades = [trade(2025, 11, 31, 5), trade(2026, 0, 15, 10), trade(2025, 5, 2, 1)];
    expect(lastTradeMonth(trades)).toEqual({ year: 2026, month: 0 });
  });

  it("is null when there are no trades", () => {
    expect(lastTradeMonth([])).toBeNull();
  });
});

describe("monthTrades / resultsByDay", () => {
  const trades = [
    trade(2026, 9, 5, 100),
    trade(2026, 9, 5, -40),
    trade(2026, 8, 30, 10),
    trade(2026, 10, 1, 10),
  ];

  it("keeps only that month's trades", () => {
    expect(monthTrades(trades, OCT)).toHaveLength(2);
  });

  it("adds up a day's P&L and trades", () => {
    expect(resultsByDay(trades).get("2026-10-05")).toEqual({ pnl: 60, trades: 2 });
  });
});

describe("buildMonth", () => {
  it("October 2026 starts on a Thursday and fills 5 weeks", () => {
    const weeks = buildMonth([], OCT);
    expect(weeks).toHaveLength(5);
    const first = weeks[0]?.cells ?? [];
    expect(first.map((c) => c.day === null)).toEqual([true, true, true, true, false, false, false]);
    expect(first[4]?.day).toBe("2026-10-01");
    const last = weeks[4]?.cells ?? [];
    expect(last[6]?.day).toBe("2026-10-31");
  });

  it("every week has 7 cells (February 2026 is exactly 4 weeks)", () => {
    const weeks = buildMonth([], { year: 2026, month: 1 });
    expect(weeks).toHaveLength(4);
    expect(weeks.every((w) => w.cells.length === 7)).toBe(true);
  });

  it("puts results on their day and totals each week", () => {
    const trades = [trade(2026, 9, 1, 100), trade(2026, 9, 2, -30), trade(2026, 9, 6, 50)];
    const weeks = buildMonth(trades, OCT);
    expect(weeks[0]?.pnl).toBe(70);
    expect(weeks[0]?.trades).toBe(2);
    expect(weeks[0]?.cells[4]?.result).toEqual({ pnl: 100, trades: 1 });
    expect(weeks[1]?.pnl).toBe(50);
    expect(weeks[2]?.trades).toBe(0);
  });
});

describe("monthSummary", () => {
  it("counts trading, winning and losing days by each day's net P&L", () => {
    const trades = [
      trade(2026, 9, 1, 100),
      trade(2026, 9, 1, -30), // day nets +70
      trade(2026, 9, 2, -50),
      trade(2026, 9, 3, 20),
      trade(2026, 9, 4, 0), // break-even day: trading day, neither win nor loss
    ];
    const s = monthSummary(trades);
    expect(s.tradingDays).toBe(4);
    expect(s.winningDays).toBe(2);
    expect(s.losingDays).toBe(1);
    expect(s.total).toBe(5);
    expect(s.netPnl).toBe(40);
    expect(s.winRate).toBe(40);
  });

  it("is all zeros for an empty month", () => {
    const s = monthSummary([]);
    expect(s.tradingDays).toBe(0);
    expect(s.total).toBe(0);
    expect(s.netPnl).toBe(0);
  });
});
