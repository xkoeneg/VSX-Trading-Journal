import { describe, expect, it } from "vitest";
import { groupShots } from "@/lib/shot-groups";
import type { TradeScreenshot } from "@/types/trading";

const shot = (id: string, timeframe: TradeScreenshot["timeframe"], position: number) => ({
  id,
  tradeId: "t",
  timeframe,
  path: `${id}.png`,
  position,
});

describe("groupShots", () => {
  it("groups by timeframe in the usual order and keeps each group in picture order", () => {
    const groups = groupShots([
      shot("d2", "daily", 3),
      shot("r", "result", 0),
      shot("d1", "daily", 1),
      shot("m", "1m", 2),
    ]);
    expect(groups.map((g) => g.timeframe)).toEqual(["result", "daily", "1m"]);
    expect(groups[1]?.shots.map((s) => s.id)).toEqual(["d1", "d2"]);
  });

  it("is empty without pictures", () => {
    expect(groupShots([])).toEqual([]);
  });
});
