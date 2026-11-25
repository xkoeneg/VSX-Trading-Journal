import { describe, expect, it } from "vitest";
import { squareCrop } from "@/lib/avatar-photo";

describe("squareCrop", () => {
  it("takes the middle of a wide picture", () => {
    expect(squareCrop(400, 200)).toEqual({ sx: 100, sy: 0, side: 200 });
  });

  it("takes the middle of a tall picture", () => {
    expect(squareCrop(200, 500)).toEqual({ sx: 0, sy: 150, side: 200 });
  });

  it("keeps a square picture whole", () => {
    expect(squareCrop(300, 300)).toEqual({ sx: 0, sy: 0, side: 300 });
  });
});
