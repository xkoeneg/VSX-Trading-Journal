import { describe, expect, it } from "vitest";
import { parseTradeForm } from "@/lib/trade-form";
import type { Trade } from "@/types/trading";

const ctx = { side: "Long" as const, accountIds: ["a1"], base: null, nextNumber: 8 };

/** A posted form. A list value is posted once per item (like the hidden inputs of the selects). */
const form = (over: Record<string, string | string[]> = {}) => {
  const data = new FormData();
  const values: Record<string, string | string[]> = {
    accountId: "a1",
    symbol: "nq",
    pnl: "120.5",
    openedAt: "2026-10-05T10:30",
    rules: "followed",
    ...over,
  };
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
};

const parse = (over: Record<string, string | string[]>, base: Trade | null = null) =>
  parseTradeForm(form(over), { ...ctx, base });

const error = (over: Record<string, string | string[]>) => {
  const result = parse(over);
  return "error" in result ? result.error : null;
};

describe("parseTradeForm", () => {
  it("collects the note written for each chart timeframe", () => {
    const result = parse({ "chartNote-daily": "  Bias up ", "chartNote-5m": "Entry here" });
    if (!("trade" in result)) throw new Error(result.error);
    expect(result.trade.chartNotes.daily).toBe("Bias up");
    expect(result.trade.chartNotes["5m"]).toBe("Entry here");
    expect(result.trade.chartNotes["1h"]).toBe("");
  });

  it("needs only an account, symbol, P&L and date", () => {
    const result = parse({});
    if (!("trade" in result)) throw new Error(result.error);
    expect(result.trade).toMatchObject({
      accountId: "a1",
      symbol: "NQ",
      pnl: 120.5,
      tradeNumber: 8,
      entry: null,
      size: null,
      risk: null,
      closedAt: null,
      rules: "followed",
      setups: [],
      confluences: [],
      mistakes: [],
    });
  });

  it("leaves the rules unreviewed when none is chosen", () => {
    const result = parse({ rules: "" });
    expect("trade" in result && result.trade.rules).toBeNull();
  });

  it("reads the optional numbers and a typed trade number", () => {
    const result = parse({
      entry: "100",
      exit: "101",
      stopLoss: "99",
      takeProfit: "103",
      size: "2",
      risk: "50",
      tradeNumber: "3",
    });
    if (!("trade" in result)) throw new Error(result.error);
    expect(result.trade).toMatchObject({
      entry: 100,
      exit: 101,
      stopLoss: 99,
      takeProfit: 103,
      size: 2,
      risk: 50,
      tradeNumber: 3,
    });
  });

  it("collects every chosen setup, confluence and mistake once", () => {
    const result = parse({
      setup: ["ORB", " Reversal ", "ORB"],
      confluence: ["FVG"],
      mistake: ["FOMO", ""],
      mistakesAnalysis: "Chased it",
      lessons: " Wait ",
    });
    if (!("trade" in result)) throw new Error(result.error);
    expect(result.trade).toMatchObject({
      setups: ["ORB", "Reversal"],
      confluences: ["FVG"],
      mistakes: ["FOMO"],
      mistakesAnalysis: "Chased it",
      lessons: "Wait",
    });
  });

  it("reads the close time and keeps only the tags from the trade being edited", () => {
    const base = { tags: ["x"] } as Trade;
    const result = parse({ closedAt: "2026-10-05T11:00" }, base);
    if (!("trade" in result)) throw new Error(result.error);
    expect(result.trade.closedAt).toBe(new Date("2026-10-05T11:00").toISOString());
    expect(result.trade.tags).toEqual(["x"]);
  });

  it("says what is wrong", () => {
    expect(error({ accountId: "nope" })).toMatch(/account/i);
    expect(error({ symbol: " " })).toMatch(/symbol/i);
    expect(error({ pnl: "" })).toMatch(/P&L/);
    expect(error({ size: "0" })).toMatch(/size/i);
    expect(error({ risk: "-5" })).toMatch(/risk/i);
    expect(error({ stopLoss: "abc" })).toMatch(/numbers/i);
    expect(error({ tradeNumber: "1.5" })).toMatch(/Trade #/);
    expect(error({ openedAt: "" })).toMatch(/date/i);
    expect(error({ closedAt: "2026-10-05T09:00" })).toMatch(/close time/i);
  });

  it("keeps the hidden MT ticket of an imported trade, and shows no ticket text of its own", () => {
    const base = { tags: [], notes: "MT ticket 1001" } as unknown as Trade;
    const typed = parse({ notes: " Took it late " }, base);
    const cleared = parse({ notes: "" }, base);
    if (!("trade" in typed) || !("trade" in cleared)) throw new Error("expected trades");
    expect(typed.trade.notes).toBe("MT ticket 1001\nTook it late");
    expect(cleared.trade.notes).toBe("MT ticket 1001");
  });

  it("saves empty notes as null for a trade that was typed in by hand", () => {
    const result = parse({ notes: "" });
    expect("trade" in result && result.trade.notes).toBeNull();
  });

  it("keeps the emotions and review time the discipline review saved, and starts new trades pending", () => {
    const base = {
      tags: [],
      emotions: ["Calm"],
      reviewedAt: "2026-10-05T12:00:00.000Z",
    } as unknown as Trade;
    const edited = parse({}, base);
    const fresh = parse({});
    if (!("trade" in edited) || !("trade" in fresh)) throw new Error("expected trades");
    expect(edited.trade).toMatchObject({
      emotions: ["Calm"],
      reviewedAt: "2026-10-05T12:00:00.000Z",
    });
    expect(fresh.trade).toMatchObject({ emotions: [], reviewedAt: null });
  });
});
