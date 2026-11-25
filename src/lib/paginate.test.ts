import { describe, expect, it } from "vitest";
import { pageCount, pageSlice } from "@/lib/paginate";

const items = Array.from({ length: 25 }, (_, i) => i + 1);

describe("pageCount", () => {
  it("rounds up and is never below 1", () => {
    expect(pageCount(0, 12)).toBe(1);
    expect(pageCount(12, 12)).toBe(1);
    expect(pageCount(13, 12)).toBe(2);
    expect(pageCount(25, 12)).toBe(3);
  });
});

describe("pageSlice", () => {
  it("returns the requested page", () => {
    expect(pageSlice(items, 1, 12)).toEqual(items.slice(0, 12));
    expect(pageSlice(items, 3, 12)).toEqual([25]);
  });

  it("clamps pages that are out of range", () => {
    expect(pageSlice(items, 0, 12)).toEqual(items.slice(0, 12));
    expect(pageSlice(items, 99, 12)).toEqual([25]);
    expect(pageSlice([], 4, 12)).toEqual([]);
  });
});
