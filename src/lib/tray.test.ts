import { describe, expect, it } from "vitest";
import {
  newestFirst,
  nextPosition,
  pickerTrades,
  shortDate,
  shotsOfTimeframe,
  stepTimeframe,
  stepTradeId,
  timeframeCounts,
  tradeText,
} from "@/lib/tray";
import type { TradeScreenshot } from "@/types/trading";

const trade = (id: string, tradeNumber: number, openedAt: string) => ({
  id,
  tradeNumber,
  openedAt,
});
const shot = (
  id: string,
  tradeId: string,
  timeframe: TradeScreenshot["timeframe"],
  position: number,
): TradeScreenshot => ({ id, tradeId, timeframe, path: `${id}.png`, position });

const trades = [
  trade("a", 1, "2026-01-01T10:00:00Z"),
  trade("b", 2, "2026-01-02T10:00:00Z"),
  trade("c", 3, "2026-01-02T10:00:00Z"),
];

describe("newestFirst", () => {
  it("puts the latest trade first and breaks a tie with the trade number", () => {
    expect(newestFirst(trades).map((t) => t.id)).toEqual(["c", "b", "a"]);
  });

  it("does not change the list it was given", () => {
    newestFirst(trades);
    expect(trades.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });
});

describe("pickerTrades", () => {
  const byTrade = new Map([["c", [shot("s1", "c", "4h", 0)]]]);

  it("lists every trade when the filter is off", () => {
    expect(pickerTrades(trades, byTrade, false, null).map((t) => t.id)).toEqual(["c", "b", "a"]);
  });

  it("keeps only trades without pictures when the filter is on", () => {
    expect(pickerTrades(trades, byTrade, true, null).map((t) => t.id)).toEqual(["b", "a"]);
  });

  it("keeps the trade being worked on even though it has pictures now", () => {
    expect(pickerTrades(trades, byTrade, true, "c").map((t) => t.id)).toEqual(["c", "b", "a"]);
  });
});

describe("stepTradeId", () => {
  const list = [{ id: "c" }, { id: "b" }, { id: "a" }];

  it("moves to the next and the previous trade", () => {
    expect(stepTradeId(list, "b", 1)).toBe("a");
    expect(stepTradeId(list, "b", -1)).toBe("c");
  });

  it("returns null past either end", () => {
    expect(stepTradeId(list, "a", 1)).toBeNull();
    expect(stepTradeId(list, "c", -1)).toBeNull();
  });

  it("starts from the first trade when the current one is not in the list", () => {
    expect(stepTradeId(list, "zzz", 1)).toBe("c");
    expect(stepTradeId(list, null, 1)).toBe("c");
    expect(stepTradeId([], null, 1)).toBeNull();
  });
});

describe("pictures of a timeframe", () => {
  const shots = [shot("1", "a", "4h", 1), shot("2", "a", "4h", 0), shot("3", "a", "1h", 0)];

  it("lists one timeframe's pictures in order", () => {
    expect(shotsOfTimeframe(shots, "4h").map((s) => s.id)).toEqual(["2", "1"]);
    expect(shotsOfTimeframe(undefined, "4h")).toEqual([]);
  });

  it("puts a new picture after the last one", () => {
    expect(nextPosition(shots, "4h")).toBe(2);
    expect(nextPosition(shots, "daily")).toBe(0);
    expect(nextPosition(undefined, "daily")).toBe(0);
  });

  it("counts the pictures of every timeframe", () => {
    const counts = timeframeCounts(shots);
    expect(counts["4h"]).toBe(2);
    expect(counts["1h"]).toBe(1);
    expect(counts.result).toBe(0);
  });
});

describe("stepTimeframe", () => {
  it("moves to the next and the previous timeframe", () => {
    expect(stepTimeframe("daily", 1)).toBe("4h");
    expect(stepTimeframe("4h", -1)).toBe("daily");
  });

  it("goes round at both ends", () => {
    expect(stepTimeframe("1m", 1)).toBe("result");
    expect(stepTimeframe("result", -1)).toBe("1m");
  });
});

describe("names", () => {
  it("shortens a date and names a trade for the pickers", () => {
    expect(shortDate("2026-08-26T12:00:00Z")).toBe("Aug 26");
    expect(tradeText({ tradeNumber: 11, symbol: "NQ", openedAt: "2026-08-26T12:00:00Z" })).toBe(
      "#11 · NQ · Aug 26",
    );
  });
});
