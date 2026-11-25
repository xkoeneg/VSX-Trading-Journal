import { describe, expect, it } from "vitest";
import { splitOffset } from "@/lib/equity-chart";

describe("splitOffset", () => {
  it("finds the line inside the box", () => {
    expect(splitOffset(6000, 4000, 5000)).toBe(0.5);
    expect(splitOffset(5400, 4900, 5000)).toBeCloseTo(0.8);
  });

  it("clamps when the line is outside the box", () => {
    expect(splitOffset(5900, 5200, 5000)).toBe(1); // everything above the line
    expect(splitOffset(4900, 4500, 5000)).toBe(0); // everything below the line
  });

  it("treats a flat box as one side", () => {
    expect(splitOffset(5100, 5100, 5000)).toBe(1);
    expect(splitOffset(4900, 4900, 5000)).toBe(0);
  });
});
