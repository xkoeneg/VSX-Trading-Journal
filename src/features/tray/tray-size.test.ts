import { describe, expect, it } from "vitest";
import {
  DENSE_BELOW_HEIGHT,
  FULL_SIZE,
  MINI_BELOW_HEIGHT,
  isDense,
  isMini,
  parseFullSize,
} from "@/features/tray/tray-size";

describe("isMini", () => {
  it("shows the mini card for a short window and the full card from the limit up", () => {
    expect(isMini(92)).toBe(true);
    expect(isMini(MINI_BELOW_HEIGHT - 1)).toBe(true);
    expect(isMini(MINI_BELOW_HEIGHT)).toBe(false);
    expect(isMini(600)).toBe(false);
  });
});

describe("isDense", () => {
  it("tightens the full card for a short window only", () => {
    expect(isDense(DENSE_BELOW_HEIGHT - 1)).toBe(true);
    expect(isDense(DENSE_BELOW_HEIGHT)).toBe(false);
    expect(isDense(600)).toBe(false);
  });
});

describe("parseFullSize", () => {
  it("keeps a sensible saved size", () => {
    expect(parseFullSize(JSON.stringify({ width: 420, height: 700 }))).toEqual({
      width: 420,
      height: 700,
    });
  });

  it("rounds, and caps an absurd size", () => {
    expect(parseFullSize(JSON.stringify({ width: 400.6, height: 99999 }))).toEqual({
      width: 401,
      height: 2000,
    });
  });

  it("falls back to the default for nothing, rubbish or a size that is too small", () => {
    expect(parseFullSize(null)).toEqual(FULL_SIZE);
    expect(parseFullSize("not json")).toEqual(FULL_SIZE);
    expect(parseFullSize("42")).toEqual(FULL_SIZE);
    expect(parseFullSize(JSON.stringify({ width: "wide", height: 700 }))).toEqual(FULL_SIZE);
    expect(parseFullSize(JSON.stringify({ width: 320, height: 100 }))).toEqual(FULL_SIZE);
  });
});
