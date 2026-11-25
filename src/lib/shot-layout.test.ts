import { describe, expect, it } from "vitest";
import { areaAspect, shotLayout } from "@/lib/shot-layout";

describe("shotLayout", () => {
  it("lets one picture fill the area and two share it", () => {
    expect(shotLayout(0)).toEqual({ cols: 1, rows: 1, hero: false });
    expect(shotLayout(1)).toEqual({ cols: 1, rows: 1, hero: false });
    expect(shotLayout(2)).toEqual({ cols: 2, rows: 1, hero: false });
  });

  it("puts a wide picture on top when there are three", () => {
    expect(shotLayout(3)).toEqual({ cols: 2, rows: 2, hero: true });
    expect(shotLayout(4)).toEqual({ cols: 2, rows: 2, hero: false });
  });

  it("grows the grid for more pictures, always with room for all of them", () => {
    for (let n = 1; n <= 30; n++) {
      const { cols, rows, hero } = shotLayout(n);
      expect(cols * rows).toBeGreaterThanOrEqual(hero ? n + 1 : n);
    }
    expect(shotLayout(6)).toMatchObject({ cols: 3, rows: 2 });
    expect(shotLayout(10)).toMatchObject({ cols: 4, rows: 3 });
  });

  it("keeps the area 16:9 until it needs more rows", () => {
    expect(areaAspect(1)).toBeCloseTo(16 / 9);
    expect(areaAspect(3)).toBeCloseTo(16 / 9);
    expect(areaAspect(4)).toBeLessThan(16 / 9);
  });
});
