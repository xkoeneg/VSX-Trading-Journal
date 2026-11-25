import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { describe, expect, it } from "vitest";
import { toneBar } from "@/lib/tone";
import { buildDashboardMetrics, profitFactorTone, rateTone, tradeStats } from "@/lib/trades";
import type { Trade } from "@/types/trading";

describe("rateTone", () => {
  it("is red below 50, yellow from 50 up to 60, green from 60", () => {
    expect(rateTone(0)).toBe("bad");
    expect(rateTone(49.9)).toBe("bad");
    expect(rateTone(50)).toBe("warn");
    expect(rateTone(59.9)).toBe("warn");
    expect(rateTone(60)).toBe("good");
    expect(rateTone(100)).toBe("good");
  });
});

describe("profitFactorTone", () => {
  it("has no verdict until there is a loss", () => {
    expect(profitFactorTone(null)).toBe("neutral");
  });

  it("is red below 1, yellow from 1 up to 1.5, green from 1.5", () => {
    expect(profitFactorTone(0.8)).toBe("bad");
    expect(profitFactorTone(1)).toBe("warn");
    expect(profitFactorTone(1.49)).toBe("warn");
    expect(profitFactorTone(1.5)).toBe("good");
  });
});

describe("toneBar", () => {
  it("maps every tone to a theme token", () => {
    expect(toneBar("good")).toBe("bg-profit");
    expect(toneBar("warn")).toBe("bg-chart-3");
    expect(toneBar("bad")).toBe("bg-loss");
    expect(toneBar("neutral")).toBe("bg-primary");
  });
});

const trade = (pnl: number, followed: boolean, id: string): Trade => ({
  id,
  accountId: "a",
  tradeNumber: 1,
  symbol: "NQ",
  side: "Long",
  session: null,
  setups: [],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: 1,
  exit: null,
  stopLoss: null,
  takeProfit: null,
  size: 1,
  pnl,
  risk: null,
  openedAt: "2026-10-01T12:00:00.000Z",
  closedAt: null,
  notes: null,
  rules: followed ? "followed" : "broken",
  mistakesAnalysis: null,
  lessons: null,
  emotions: [],
  reviewedAt: null,
  chartNotes: NO_CHART_NOTES,
});

describe("buildDashboardMetrics tones", () => {
  const tones = (trades: Trade[]) =>
    Object.fromEntries(buildDashboardMetrics(tradeStats(trades)).map((m) => [m.id, m.tone]));

  it("is neutral everywhere with no trades", () => {
    expect(tones([])).toEqual({
      "win-rate": "neutral",
      "profit-factor": "neutral",
      "avg-win-loss": "neutral",
      "discipline-rate": "neutral",
    });
  });

  it("colors win rate, profit factor and discipline, but not avg win / loss", () => {
    // 1 win (+100), 1 loss (-100): win rate 50% (yellow), profit factor 1 (yellow), discipline 50%.
    const mixed = [trade(100, true, "1"), trade(-100, false, "2")];
    expect(tones(mixed)).toEqual({
      "win-rate": "warn",
      "profit-factor": "warn",
      "avg-win-loss": "neutral",
      "discipline-rate": "warn",
    });
    // 1 win, 2 losses: win rate 33% (red), profit factor 0.5 (red), all rules broken (red).
    const bad = [trade(100, false, "1"), trade(-100, false, "2"), trade(-100, false, "3")];
    expect(tones(bad)).toMatchObject({
      "win-rate": "bad",
      "profit-factor": "bad",
      "discipline-rate": "bad",
    });
  });
});
