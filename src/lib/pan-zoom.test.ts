import { describe, expect, it } from "vitest";
import { clampView, FIT, MAX_SCALE, panBy, zoomAt } from "@/lib/pan-zoom";

const W = 800;
const H = 600;

describe("pan and zoom", () => {
  it("zooms in on the spot under the pointer", () => {
    const view = zoomAt(FIT, 2, 400, 300, W, H);
    expect(view.scale).toBe(2);
    // The pixel that was under the pointer is still under it.
    expect(400 * 2 + view.x).toBe(400);
    const corner = zoomAt(FIT, 2, 0, 0, W, H);
    expect(corner).toEqual({ scale: 2, x: 0, y: 0 });
  });

  it("keeps the same spot under the pointer when zooming again", () => {
    const first = zoomAt(FIT, 2, 600, 200, W, H);
    const second = zoomAt(first, 1.5, 600, 200, W, H);
    // content point under the pointer = (pointer - offset) / scale
    expect((600 - first.x) / first.scale).toBeCloseTo((600 - second.x) / second.scale);
    expect((200 - first.y) / first.scale).toBeCloseTo((200 - second.y) / second.scale);
  });

  it("never zooms out past fit or in past the limit", () => {
    expect(zoomAt(FIT, 0.1, 100, 100, W, H)).toEqual(FIT);
    expect(zoomAt(FIT, 100, 100, 100, W, H).scale).toBe(MAX_SCALE);
  });

  it("zooming out returns to fit with the picture centred", () => {
    const zoomed = zoomAt(FIT, 4, 700, 500, W, H);
    expect(zoomAt(zoomed, 0.01, 700, 500, W, H)).toEqual(FIT);
  });

  it("pans, but never past the picture's edges", () => {
    const zoomed = { scale: 2, x: 0, y: 0 };
    expect(panBy(zoomed, -100, -50, W, H)).toEqual({ scale: 2, x: -100, y: -50 });
    expect(panBy(zoomed, 500, 500, W, H)).toEqual(zoomed);
    expect(panBy(zoomed, -5000, -5000, W, H)).toEqual({ scale: 2, x: -W, y: -H });
    expect(panBy(FIT, 40, 40, W, H)).toEqual(FIT);
  });

  it("clamps a view that is out of range", () => {
    expect(clampView({ scale: 20, x: 5, y: 5 }, W, H)).toEqual({ scale: MAX_SCALE, x: 0, y: 0 });
  });
});
