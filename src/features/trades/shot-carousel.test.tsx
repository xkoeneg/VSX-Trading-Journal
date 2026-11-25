import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShotCarousel } from "@/features/trades/shot-carousel";
import type { TradeScreenshot } from "@/types/trading";

vi.mock("@/features/trades/trade-screenshot", () => ({
  TradeScreenshot: ({ path, alt }: { path: string; alt: string }) => <img alt={alt} src={path} />,
}));
afterEach(cleanup);

const shot = (id: string): TradeScreenshot => ({
  id,
  tradeId: "t",
  timeframe: "result",
  path: `${id}.png`,
  position: 0,
});

describe("ShotCarousel", () => {
  it("has no arrows for a single picture", () => {
    render(<ShotCarousel shots={[shot("a")]} alt="chart" />);
    expect(screen.getByAltText("chart")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next picture" })).toBeNull();
  });

  it("flips through the pictures and wraps around", () => {
    render(<ShotCarousel shots={[shot("a"), shot("b"), shot("c")]} alt="chart" />);
    expect(screen.getByAltText("chart (1 of 3)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
    expect(screen.getByAltText("chart (2 of 3)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Previous picture" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous picture" }));
    expect(screen.getByAltText("chart (3 of 3)")).toBeTruthy();
  });
});
