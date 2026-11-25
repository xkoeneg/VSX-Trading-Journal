import { describe, expect, it } from "vitest";
import {
  draftFromSaved,
  insertShot,
  moveShot,
  savePlan,
  shotsOf,
  type DraftShot,
} from "@/lib/draft-shots";
import type { TradeScreenshot } from "@/types/trading";

const saved = (
  id: string,
  timeframe: TradeScreenshot["timeframe"],
  position = 0,
): TradeScreenshot => ({
  id,
  tradeId: "t1",
  timeframe,
  path: `u/${id}.png`,
  position,
});
const fresh = (key: string, timeframe: DraftShot["timeframe"]): DraftShot => ({
  key,
  timeframe,
  saved: null,
  file: new File(["x"], `${key}.png`, { type: "image/png" }),
  previewUrl: "blob:x",
});
const keys = (items: DraftShot[]) => items.map((s) => s.key);

describe("draft shots", () => {
  const start = draftFromSaved([
    saved("a", "daily", 0),
    saved("b", "daily", 1),
    saved("c", "4h", 0),
  ]);

  it("moves a picture to another one's place, only inside its timeframe", () => {
    expect(keys(moveShot(start, "b", "a"))).toEqual(["b", "a", "c"]);
    expect(moveShot(start, "a", "c")).toBe(start);
    expect(moveShot(start, "a", "a")).toBe(start);
  });

  it("adds a picture last in its timeframe, or before a given one", () => {
    expect(keys(insertShot(start, fresh("n", "4h"), null))).toEqual(["a", "b", "c", "n"]);
    expect(keys(insertShot(start, fresh("n", "daily"), "b"))).toEqual(["a", "n", "b", "c"]);
    expect(keys(insertShot(start, fresh("n", "daily"), "c"))).toEqual(["a", "b", "c", "n"]);
  });

  it("lists one timeframe's pictures", () => {
    expect(keys(shotsOf(start, "daily"))).toEqual(["a", "b"]);
  });

  it("plans nothing when nothing changed", () => {
    const plan = savePlan(start, [
      saved("a", "daily", 0),
      saved("b", "daily", 1),
      saved("c", "4h", 0),
    ]);
    expect(plan).toEqual({ removed: [], moves: [], uploads: [] });
  });

  it("plans removed, moved and new pictures", () => {
    const existing = [saved("a", "daily", 0), saved("b", "daily", 1), saved("c", "4h", 0)];
    const edited = insertShot(
      moveShot(start, "b", "a").filter((s) => s.key !== "c"),
      fresh("n", "1h"),
      null,
    );
    const plan = savePlan(edited, existing);
    expect(plan.removed).toEqual(["c"]);
    expect(plan.moves).toEqual([
      { id: "b", position: 0 },
      { id: "a", position: 1 },
    ]);
    expect(plan.uploads.map((u) => [u.shot.key, u.position])).toEqual([["n", 0]]);
  });
});
