import { describe, expect, it } from "vitest";
import {
  buildBackup,
  buildTradesFile,
  parseBackup,
  planTradesImport,
  tradesToCsv,
} from "@/lib/backup";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { Trade, TradeScreenshot } from "@/types/trading";

const trade = (
  id: string,
  tradeNumber: number,
  pnl: number,
  openedAt: string,
  risk: number | null = 100,
): Trade => ({
  id,
  accountId: "a1",
  tradeNumber,
  symbol: "NQ",
  side: "Long",
  session: null,
  setups: [],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: 100,
  exit: 101,
  stopLoss: null,
  takeProfit: null,
  size: 1,
  pnl,
  risk,
  openedAt,
  closedAt: null,
  notes: '=cmd, "quoted"',
  rules: null,
  mistakesAnalysis: null,
  lessons: null,
  emotions: [],
  reviewedAt: null,
  chartNotes: NO_CHART_NOTES,
});

const trades = [
  trade("t1", 1, 250, "2026-08-26T02:10:00.000Z"),
  trade("t2", 2, -100, "2026-08-27T02:10:00.000Z"),
  trade("t3", 3, 0, "2026-08-28T02:10:00.000Z", null),
];
const mine = [{ id: "a1", name: "Main" }];
// Another journal: the same account name, another id.
const theirs = [{ id: "zzz", name: "main" }];
const shots: TradeScreenshot[] = [
  { id: "s1", tradeId: "t1", timeframe: "result", path: "u/p.png", position: 0 },
];

describe("trades CSV", () => {
  it("exports one row per trade with its status and R:R", () => {
    const rows = tradesToCsv(trades, mine).trim().split("\r\n");
    expect(rows[0]).toBe("Date,Account,Pair,Side,Entry,Exit,Size,Risk,PnL,R:R,Status");
    expect(rows[1]).toBe("2026-08-26T02:10:00.000Z,Main,NQ,Long,100,101,1,100,250,2.5,Win");
    expect(rows[3]).toBe("2026-08-28T02:10:00.000Z,Main,NQ,Long,100,101,1,,0,,BE");
  });

  it("imports into the account with the same name and numbers the trades", () => {
    const result = planTradesImport(tradesToCsv(trades, mine), "t.csv", theirs, []);
    if (!result.ok) throw new Error(result.error);
    expect(result.plan.trades.map((t) => t.tradeNumber)).toEqual([1, 2, 3]);
    expect(result.plan.trades.every((t) => t.accountId === "zzz")).toBe(true);
    expect(result.plan.trades.map((t) => t.risk)).toEqual([100, 100, null]);
  });

  it("skips trades that are already there and rows without an account", () => {
    const csv = tradesToCsv(trades, mine);
    const first = planTradesImport(csv, "t.csv", theirs, []);
    if (!first.ok) throw new Error(first.error);
    const again = planTradesImport(csv, "t.csv", theirs, first.plan.trades);
    expect(again.ok && again.plan.trades).toHaveLength(0);
    expect(again.ok && again.plan.duplicates).toBe(3);
    const none = planTradesImport(csv, "t.csv", [{ id: "q", name: "Other" }], []);
    expect(none.ok && none.plan.noAccount).toBe(3);
  });

  it("asks for the needed columns", () => {
    expect(planTradesImport("hello", "t.csv", mine, [])).toEqual({
      ok: false,
      error: "That CSV needs the columns Date, Account, Pair and PnL.",
    });
  });
});

describe("trades JSON", () => {
  const json = JSON.stringify(buildTradesFile(trades, mine, shots));

  it("keeps ids and picture records, and finds the account by name", () => {
    const result = planTradesImport(json, "t.json", theirs, []);
    if (!result.ok) throw new Error(result.error);
    expect(result.plan.trades.map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
    expect(result.plan.trades[0]?.accountId).toBe("zzz");
    expect(result.plan.screenshots).toHaveLength(1);
  });

  it("gives a free number when the saved one is taken", () => {
    const result = planTradesImport(json, "t.json", mine, [
      trade("old", 1, 5, "2026-01-01T00:00:00.000Z"),
    ]);
    expect(result.ok && result.plan.trades.map((t) => t.tradeNumber)).toEqual([2, 3, 4]);
  });
});

describe("full backup file", () => {
  it("rejects files that are not a backup", () => {
    expect(parseBackup("nope").ok).toBe(false);
    expect(parseBackup('{"format":"other"}').ok).toBe(false);
    expect(parseBackup('{"format":"vsx-backup","version":1,"data":{}}').ok).toBe(false);
  });

  it("rejects a backup from a newer version", () => {
    const file = buildBackup({} as never);
    expect(parseBackup(JSON.stringify({ ...file, version: 99 })).ok).toBe(false);
  });
});
