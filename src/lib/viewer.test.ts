import { describe, expect, it } from "vitest";
import {
  buildViewerMonth,
  cleanPasscode,
  filterViewerTrades,
  lastViewerMonth,
  profitFactor,
  tally,
  tallyLabel,
  tallyTone,
  winRate,
  viewerAsTrade,
  viewerMonthSummary,
} from "@/lib/viewer";
import { tradeOutcome, tradeR } from "@/lib/trades";
import type { ViewerTrade } from "@/types/share";

/** A viewer trade at noon local time on the given day, so the local date is the same everywhere. */
function trade(day: string, over: Partial<ViewerTrade> = {}): ViewerTrade {
  const [y = 2026, m = 1, d = 1] = day.split("-").map(Number);
  return {
    id: `${day}-${over.tradeNumber ?? 1}`,
    tradeNumber: 1,
    symbol: "XAUUSD",
    side: "Long",
    openedAt: new Date(y, m - 1, d, 12, 0).toISOString(),
    closedAt: null,
    r: null,
    outcome: "Win",
    pnl: null,
    risk: null,
    account: null,
    shot: null,
    ...over,
  };
}

const friendTrades = [
  trade("2026-11-02", { r: 2, outcome: "Win" }),
  trade("2026-11-02", { r: -1, outcome: "Loss", tradeNumber: 2 }),
  trade("2026-11-10", { r: 1.5, outcome: "Win" }),
];

describe("tally", () => {
  it("adds up R for a friend and leaves the dollars empty", () => {
    const t = tally(friendTrades, false);
    expect(t).toMatchObject({
      trades: 3,
      wins: 2,
      losses: 1,
      netR: 2.5,
      grossWinR: 3.5,
      grossLossR: 1,
    });
    expect(t.pnl).toBeNull();
    expect(t.grossWin).toBeNull();
  });

  it("adds up the dollars too for an investor", () => {
    const t = tally(
      [
        trade("2026-11-02", { r: 2, pnl: 200 }),
        trade("2026-11-03", { r: -1, pnl: -100, outcome: "Loss" }),
      ],
      true,
    );
    expect(t.pnl).toBe(100);
    expect(t.grossWin).toBe(200);
    expect(t.grossLoss).toBe(100);
  });

  it("doesn't show float dust", () => {
    const t = tally([trade("2026-11-02", { r: 0.1 }), trade("2026-11-02", { r: 0.2 })], false);
    expect(t.netR).toBe(0.3);
  });

  it("skips trades without an R when adding R", () => {
    const t = tally([trade("2026-11-02", { r: null }), trade("2026-11-02", { r: 1 })], false);
    expect(t.rTrades).toBe(1);
    expect(t.netR).toBe(1);
    expect(t.trades).toBe(2);
  });
});

describe("tone and label", () => {
  it("colours by R for a friend and by dollars for an investor", () => {
    expect(tallyTone(tally([trade("2026-11-02", { r: -1, outcome: "Loss" })], false))).toBe("loss");
    expect(tallyTone(tally([trade("2026-11-02", { r: 1, pnl: -5 })], true))).toBe("loss");
  });

  it("falls back to wins versus losses when no trade has an R", () => {
    expect(tallyTone(tally([trade("2026-11-02")], false))).toBe("profit");
    expect(tallyLabel(tally([trade("2026-11-02")], false))).toEqual({ main: "1W 0L", sub: null });
  });

  it("shows R only for a friend and dollars with R under for an investor", () => {
    expect(tallyLabel(tally(friendTrades, false))).toEqual({ main: "+2.5R", sub: null });
    expect(tallyLabel(tally([trade("2026-11-02", { r: 2, pnl: 1240 })], true))).toEqual({
      main: "+$1.2K",
      sub: "+2R",
    });
  });
});

describe("profit factor and win rate", () => {
  it("uses R for a friend and dollars for an investor", () => {
    expect(profitFactor(tally(friendTrades, false))).toEqual({ value: 3.5, win: 3.5, loss: 1 });
    const money = tally(
      [trade("2026-11-02", { pnl: 300 }), trade("2026-11-03", { pnl: -100, outcome: "Loss" })],
      true,
    );
    expect(profitFactor(money).value).toBe(3);
  });

  it("is null until there is a loss", () => {
    expect(profitFactor(tally([trade("2026-11-02", { r: 1 })], false)).value).toBeNull();
  });

  it("is 0 without trades", () => {
    expect(winRate(tally([], false))).toBe(0);
  });
});

describe("buildViewerMonth", () => {
  const weeks = buildViewerMonth(friendTrades, { year: 2026, month: 10 }, false);

  it("makes weeks of 7 cells, Sunday first", () => {
    expect(weeks.every((w) => w.cells.length === 7)).toBe(true);
    // 1 Nov 2026 is a Sunday: the first cell is day 1.
    expect(weeks[0]?.cells[0]?.day).toBe("2026-11-01");
  });

  it("puts each day's trades and each week's total in place", () => {
    const cells = weeks.flatMap((w) => w.cells);
    expect(cells.find((c) => c.day === "2026-11-02")?.tally?.netR).toBe(1);
    expect(cells.find((c) => c.day === "2026-11-03")?.tally).toBeNull();
    expect(weeks[0]?.tally?.trades).toBe(2);
    expect(weeks[1]?.tally?.netR).toBe(1.5);
  });

  it("leaves out trades of other months", () => {
    const other = buildViewerMonth(friendTrades, { year: 2026, month: 9 }, false);
    expect(other.every((w) => w.tally === null)).toBe(true);
  });
});

describe("lastViewerMonth and filterViewerTrades", () => {
  it("opens on the month of the newest trade", () => {
    expect(lastViewerMonth(friendTrades)).toEqual({ year: 2026, month: 10 });
    expect(lastViewerMonth([])).toBeNull();
  });

  it("filters by outcome and by day, newest first", () => {
    expect(filterViewerTrades(friendTrades, "Win", null).map((t) => t.r)).toEqual([1.5, 2]);
    expect(filterViewerTrades(friendTrades, "all", "2026-11-02")).toHaveLength(2);
    expect(filterViewerTrades(friendTrades, "Loss", "2026-11-10")).toHaveLength(0);
  });
});

describe("cleanPasscode", () => {
  it("upper-cases, drops spaces and dashes and stops at 8", () => {
    expect(cleanPasscode(" p9v-pgg kq ")).toBe("P9VPGGKQ");
    expect(cleanPasscode("abcdefghijkl")).toBe("ABCDEFGH");
  });
});

describe("viewerAsTrade", () => {
  it("leaves everything a viewer is not allowed to know empty", () => {
    const t = viewerAsTrade(trade("2026-11-02", { pnl: 50, risk: 25 }), true);
    expect([t.setups, t.confluences, t.mistakes, t.tags, t.emotions]).toEqual([[], [], [], [], []]);
    expect([t.session, t.rules]).toEqual([null, null]);
    expect([t.notes, t.lessons, t.entry, t.exit, t.size]).toEqual([null, null, null, null, null]);
    expect(tradeR(t)).toBe(2);
  });

  it("gives a friend the R instead of dollars, and keeps Win / Loss without an R", () => {
    const withR = viewerAsTrade(trade("2026-11-02", { r: -1.5, outcome: "Loss" }), false);
    expect(withR.pnl).toBe(-1.5);
    expect(tradeR(withR)).toBe(-1.5);
    const noR = viewerAsTrade(trade("2026-11-03", { r: null, outcome: "Win" }), false);
    expect(tradeOutcome(noR)).toBe("Win");
    expect(noR.risk).toBeNull();
  });
});

describe("viewerMonthSummary", () => {
  it("adds up the month and counts its winning and losing days", () => {
    const trades = [
      trade("2026-11-02", { tradeNumber: 1, r: 2, outcome: "Win", pnl: 100 }),
      trade("2026-11-02", { tradeNumber: 2, r: -1, outcome: "Loss", pnl: -50 }),
      trade("2026-11-04", { tradeNumber: 1, r: -1, outcome: "Loss", pnl: -50 }),
      trade("2026-10-30", { tradeNumber: 1, r: 1, outcome: "Win", pnl: 50 }),
    ];
    const s = viewerMonthSummary(trades, { year: 2026, month: 10 }, true);
    expect(s.tally.trades).toBe(3);
    expect(s.tally.pnl).toBe(0);
    expect([s.tradingDays, s.winningDays, s.losingDays]).toEqual([2, 1, 1]);
  });
});
