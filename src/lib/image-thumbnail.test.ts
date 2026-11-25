import { describe, expect, it } from "vitest";
import { fitWithin } from "@/lib/image-thumbnail";

describe("fitWithin", () => {
  it("scales the longest side down to the limit and keeps the proportions", () => {
    expect(fitWithin(3840, 2160, 640)).toEqual({ width: 640, height: 360 });
    expect(fitWithin(1080, 1920, 640)).toEqual({ width: 360, height: 640 });
  });

  it("never scales a small picture up", () => {
    expect(fitWithin(400, 300, 640)).toEqual({ width: 400, height: 300 });
  });

  it("never returns a zero side", () => {
    expect(fitWithin(10000, 1, 640)).toEqual({ width: 640, height: 1 });
  });
});
