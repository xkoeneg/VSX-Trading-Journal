import { describe, expect, it } from "vitest";
import { buildBoneHand, HAND_TIP, HAND_VIEW } from "@/lib/bone-hand";

describe("buildBoneHand", () => {
  it("draws a hidden-from-screen-readers SVG with many bones", () => {
    const svg = buildBoneHand();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("viewBox")).toBe(`0 0 ${HAND_VIEW.width} ${HAND_VIEW.height}`);
    // five fingers' worth of bones plus the wrist and forearm
    expect(svg.querySelectorAll("g").length).toBeGreaterThan(20);
  });

  it("keeps the fingertip inside the drawing", () => {
    expect(HAND_TIP.x).toBeGreaterThan(0);
    expect(HAND_TIP.x).toBeLessThan(HAND_VIEW.width);
    expect(HAND_TIP.y).toBeGreaterThan(0);
    expect(HAND_TIP.y).toBeLessThan(HAND_VIEW.height);
  });
});
