import { describe, expect, it } from "vitest";
import { pointsBetween, tradeDuration } from "@/lib/trade-preview";

const at = (m: number) => new Date(Date.UTC(2026, 8, 9, 0, 0) + m * 60_000).toISOString();

describe("tradeDuration", () => {
  it("says minutes, hours and days in plain words", () => {
    expect(tradeDuration(at(0), at(3))).toBe("3 mins");
    expect(tradeDuration(at(0), at(1))).toBe("1 min");
    expect(tradeDuration(at(0), at(65))).toBe("1 hr 5 mins");
    expect(tradeDuration(at(0), at(120))).toBe("2 hrs");
    expect(tradeDuration(at(0), at(26 * 60))).toBe("1 day 2 hrs");
    expect(tradeDuration(at(0), at(0))).toBe("Under 1 min");
  });

  it("has nothing to say without a valid end", () => {
    expect(tradeDuration(at(5), null)).toBeNull();
    expect(tradeDuration(at(5), at(1))).toBeNull();
    expect(tradeDuration(at(5), "nope")).toBeNull();
  });
});

describe("pointsBetween", () => {
  it("is the distance either way, rounded to a whole number", () => {
    expect(pointsBetween(29415.59, 29451.44)).toBe("36");
    expect(pointsBetween(29451.44, 29415.59)).toBe("36");
    expect(pointsBetween(100, 90)).toBe("10");
    expect(pointsBetween(10, 12.88)).toBe("3");
  });

  it("is null when a price is missing", () => {
    expect(pointsBetween(null, 5)).toBeNull();
    expect(pointsBetween(5, null)).toBeNull();
  });
});
