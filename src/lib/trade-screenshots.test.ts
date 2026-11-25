import { describe, expect, it } from "vitest";
import { coverPath, screenshotsByTrade } from "@/lib/trade-screenshots";
import type { TradeScreenshot, TradeTimeframe } from "@/types/trading";

const shot = (id: string, tradeId: string, timeframe: TradeTimeframe): TradeScreenshot => ({
  id,
  tradeId,
  timeframe,
  path: `u/${id}.png`,
  position: 0,
});

describe("screenshotsByTrade", () => {
  it("orders the pictures of one timeframe by the place the user gave them", () => {
    const list = [
      { ...shot("a", "t1", "4h"), position: 1 },
      { ...shot("b", "t1", "4h"), position: 0 },
    ];
    expect(
      screenshotsByTrade(list)
        .get("t1")
        ?.map((s) => s.id),
    ).toEqual(["b", "a"]);
  });

  it("groups by trade and orders each trade by timeframe", () => {
    const map = screenshotsByTrade([
      shot("a", "t1", "1h"),
      shot("b", "t2", "daily"),
      shot("c", "t1", "result"),
      shot("d", "t1", "4h"),
    ]);
    expect(map.get("t1")?.map((s) => s.id)).toEqual(["c", "d", "a"]);
    expect(map.get("t2")?.map((s) => s.id)).toEqual(["b"]);
    expect(map.get("none")).toBeUndefined();
  });
});

describe("coverPath", () => {
  it("prefers the Execution/Result shot, then the first one", () => {
    expect(coverPath([shot("a", "t", "result"), shot("b", "t", "4h")])).toBe("u/a.png");
    expect(coverPath([shot("b", "t", "4h"), shot("c", "t", "1h")])).toBe("u/b.png");
  });

  it("is null without screenshots", () => {
    expect(coverPath([])).toBeNull();
    expect(coverPath(undefined)).toBeNull();
  });
});
