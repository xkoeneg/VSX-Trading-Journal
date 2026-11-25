import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { ZoomStage } from "@/features/trades/zoom-stage";

beforeAll(() => {
  // jsdom has no layout: give the window a size.
  Element.prototype.getBoundingClientRect = () =>
    ({ width: 800, height: 600, left: 0, top: 0, right: 800, bottom: 600, x: 0, y: 0 }) as DOMRect;
});
afterEach(cleanup);

const scale = () => screen.getByText(/%$/).textContent;
const stage = () => screen.getByAltText("chart").closest("div[class*='touch-none']") as HTMLElement;

describe("ZoomStage", () => {
  it("starts fitted at 100%", () => {
    render(<ZoomStage url="blob:x" alt="chart" />);
    expect(scale()).toBe("100%");
  });

  it("zooms with the buttons and goes back with fit", () => {
    render(<ZoomStage url="blob:x" alt="chart" />);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(scale()).toBe("150%");
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(scale()).toBe("100%");
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Fit to window" }));
    expect(scale()).toBe("100%");
  });

  it("zooms with the mouse wheel, toward the mouse", () => {
    render(<ZoomStage url="blob:x" alt="chart" />);
    fireEvent.wheel(stage(), { deltaY: -400, clientX: 700, clientY: 500 });
    expect(Number.parseInt(scale() ?? "0")).toBeGreaterThan(100);
    const moved = (screen.getByAltText("chart").parentElement as HTMLElement).style.transform;
    expect(moved).not.toContain("translate(0px, 0px)");
  });

  it("zooms in on a double-click and back on the next", () => {
    render(<ZoomStage url="blob:x" alt="chart" />);
    fireEvent.doubleClick(stage(), { clientX: 400, clientY: 300 });
    expect(scale()).toBe("250%");
    fireEvent.doubleClick(stage());
    expect(scale()).toBe("100%");
  });
});
