import { describe, expect, it } from "vitest";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import {
  dayStatuses,
  dayStreaks,
  disciplineMonth,
  disciplineStats,
  inRange,
  isReviewed,
  milestoneTier,
  pendingTrades,
  reviewedTrade,
  reviewedTrades,
  topCounts,
  tradeStreak,
  type DayStatus,
  type ReviewInput,
} from "@/lib/discipline";
import type { Trade } from "@/types/trading";

let next = 0;
/** A reviewed trade (followed) opened on the given October 2026 day, unless `over` says otherwise. */
const trade = (day: number, over: Partial<Trade> = {}): Trade => ({
  id: `t${(next += 1)}`,
  accountId: "a1",
  tradeNumber: next,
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
  pnl: 10,
  risk: null,
  openedAt: new Date(2026, 9, day, 10).toISOString(),
  closedAt: null,
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  lessons: null,
  emotions: ["Calm"],
  reviewedAt: new Date(2026, 9, day, 20).toISOString(),
  chartNotes: NO_CHART_NOTES,
  ...over,
});
const broken = (day: number, pnl = -20) => trade(day, { rules: "broken", pnl });
const pending = (day: number) => trade(day, { emotions: [], reviewedAt: null });

describe("reviewed and pending", () => {
  it("a trade is reviewed once it has a rules status and at least one emotion; mistakes do not matter", () => {
    expect(isReviewed(trade(5))).toBe(true);
    expect(isReviewed(pending(5))).toBe(false);
    expect(isReviewed(trade(5, { rules: null }))).toBe(false);
    expect(isReviewed(trade(5, { emotions: [], mistakes: ["FOMO"] }))).toBe(false);
  });

  it("lists the pending trades newest first", () => {
    const list = [pending(3), trade(4), pending(9)];
    expect(pendingTrades(list).map((t) => t.openedAt)).toEqual([
      list[2]?.openedAt,
      list[0]?.openedAt,
    ]);
  });
});

describe("trades opened at the same time", () => {
  const at = new Date(2026, 9, 5, 10, 30).toISOString();
  const numbered = (n: number, over: Partial<Trade> = {}) =>
    trade(5, { tradeNumber: n, openedAt: at, ...over });

  it("lists the higher trade number first, whatever order they came in", () => {
    const list = [numbered(8), numbered(9), numbered(7)];
    expect(reviewedTrades(list).map((x) => x.tradeNumber)).toEqual([9, 8, 7]);
  });

  it("does the same for the pending trades", () => {
    const list = [numbered(12, { emotions: [] }), numbered(15, { emotions: [] })];
    expect(pendingTrades(list).map((x) => x.tradeNumber)).toEqual([15, 12]);
  });

  it("still puts a later trade above an earlier one, even with a lower number", () => {
    const later = trade(6, { tradeNumber: 1 });
    expect(reviewedTrades([numbered(9), later]).map((x) => x.tradeNumber)).toEqual([1, 9]);
  });
});

describe("disciplineStats", () => {
  it("counts reviewed trades only, the follow rate and the average loss of broken trades", () => {
    const stats = disciplineStats([
      trade(1),
      broken(2, -20),
      broken(3, -40),
      broken(4, 5),
      pending(5),
    ]);
    expect(stats).toMatchObject({ followed: 1, broken: 3, reviewed: 4, followRate: 25 });
    expect(stats.avgLossBroken).toBe(-30);
  });

  it("is all zero without reviewed trades", () => {
    expect(disciplineStats([pending(1)])).toEqual({
      followed: 0,
      broken: 0,
      reviewed: 0,
      followRate: 0,
      avgLossBroken: 0,
    });
  });
});

describe("days and streaks", () => {
  it("judges each day: one broken trade breaks it, one pending trade leaves it open", () => {
    const status = dayStatuses([
      trade(1),
      trade(1),
      trade(2),
      broken(2),
      trade(3),
      pending(3),
      broken(4),
      pending(4),
    ]);
    expect(status.get("2026-10-01")).toBe("clean");
    expect(status.get("2026-10-02")).toBe("broken");
    expect(status.get("2026-10-03")).toBe("pending");
    expect(status.get("2026-10-04")).toBe("broken");
    expect(status.get("2026-10-05")).toBeUndefined();
  });

  it("only perfect days add up; a broken day sends the streak back to zero", () => {
    const statuses = new Map<string, DayStatus>([
      ["2026-10-01", "clean"],
      ["2026-10-02", "clean"],
      ["2026-10-03", "broken"],
      ["2026-10-04", "pending"],
      ["2026-10-05", "clean"],
    ]);
    expect(dayStreaks(statuses)).toEqual({ current: 1, best: 2, total: 3 });
    statuses.set("2026-10-06", "broken");
    expect(dayStreaks(statuses)).toEqual({ current: 0, best: 2, total: 3 });
  });

  it("names the tier from the total clean days", () => {
    expect(milestoneTier(0)).toBe("Unranked");
    expect(milestoneTier(6)).toBe("Unranked");
    expect(milestoneTier(7)).toBe("Bronze");
    expect(milestoneTier(29)).toBe("Silver");
    expect(milestoneTier(30)).toBe("Gold");
    expect(milestoneTier(90)).toBe("Diamond");
  });

  it("counts the trades in a row that followed the rules, newest first", () => {
    expect(tradeStreak([trade(1), broken(2), trade(3), trade(4), pending(5)])).toBe(2);
    expect(tradeStreak([broken(9), trade(1)])).toBe(0);
  });
});

describe("month grid", () => {
  it("lays a month out Monday first, in whole weeks", () => {
    // 1 October 2026 is a Thursday: three blanks first, 35 cells in all.
    const cells = disciplineMonth(new Map<string, DayStatus>([["2026-10-05", "broken"]]), {
      year: 2026,
      month: 9,
    });
    expect(cells).toHaveLength(35);
    expect(cells.slice(0, 3).every((c) => c.day === null)).toBe(true);
    expect(cells[3]).toMatchObject({ day: "2026-10-01", dayOfMonth: 1 });
    expect(cells.find((c) => c.day === "2026-10-05")?.status).toBe("broken");
    expect(cells[33]?.day).toBe("2026-10-31");
  });
});

describe("ranges", () => {
  const now = new Date(2026, 9, 14, 12); // a Wednesday

  it("this week starts on Monday, this month on the 1st, last 30 days include today", () => {
    const at = (m: number, d: number) =>
      trade(1, { openedAt: new Date(2026, m, d, 9).toISOString() });
    expect(inRange(at(9, 12), "week", now)).toBe(true);
    expect(inRange(at(9, 11), "week", now)).toBe(false);
    expect(inRange(at(9, 1), "month", now)).toBe(true);
    expect(inRange(at(8, 30), "month", now)).toBe(false);
    expect(inRange(at(8, 15), "30d", now)).toBe(true);
    expect(inRange(at(8, 14), "30d", now)).toBe(false);
    expect(inRange(at(0, 1), "all", now)).toBe(true);
  });
});

describe("topCounts", () => {
  it("counts each name once per reviewed trade, most picked first", () => {
    const list = [
      trade(1, { emotions: ["Calm", "FOMO"] }),
      trade(2, { emotions: ["FOMO", "FOMO"] }),
      trade(3, { emotions: ["Calm"] }),
      trade(4, { emotions: ["Revenge"], rules: null }),
    ];
    expect(topCounts(list, (t) => t.emotions)).toEqual([
      { name: "Calm", count: 2 },
      { name: "FOMO", count: 2 },
    ]);
  });
});

describe("reviewedTrade", () => {
  const input: ReviewInput = {
    rules: "broken",
    emotions: ["FOMO"],
    mistakes: ["Early exit"],
    summary: "  Chased ",
  };

  it("saves the review on the trade, without its id, and stamps the review time", () => {
    const now = new Date("2026-10-20T01:00:00.000Z");
    const saved = reviewedTrade(pending(5), input, now);
    expect(saved).toMatchObject({
      rules: "broken",
      emotions: ["FOMO"],
      mistakes: ["Early exit"],
      lessons: "Chased",
      reviewedAt: "2026-10-20T01:00:00.000Z",
    });
    expect(saved).not.toHaveProperty("id");
  });

  it("keeps the first review time when a trade is reviewed again, and an empty summary is none", () => {
    const first = trade(5, { reviewedAt: "2026-10-06T00:00:00.000Z" });
    const saved = reviewedTrade(first, { ...input, summary: "  " }, new Date());
    expect(saved.reviewedAt).toBe("2026-10-06T00:00:00.000Z");
    expect(saved.lessons).toBeNull();
  });
});
