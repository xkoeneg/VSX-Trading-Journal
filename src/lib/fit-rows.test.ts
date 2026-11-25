import { describe, expect, it } from "vitest";
import { fitRows } from "@/lib/fit-rows";

describe("fitRows", () => {
  it("counts whole rows that fit", () => {
    expect(fitRows(402, 61, 5)).toBe(6);
    expect(fitRows(488, 61, 5)).toBe(8);
  });
  it("never goes below the minimum", () => {
    expect(fitRows(120, 61, 5)).toBe(5);
    expect(fitRows(0, 61, 5)).toBe(5);
  });
  it("is safe with a bad row height", () => {
    expect(fitRows(400, 0, 5)).toBe(5);
  });
});
