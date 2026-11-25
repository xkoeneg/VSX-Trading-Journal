import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StreakCard } from "@/features/discipline/streak-card";
import type { DayStatus } from "@/lib/discipline";

afterEach(cleanup);

const statuses = (entries: [string, DayStatus][]) => new Map<string, DayStatus>(entries);
const filled = (container: HTMLElement) =>
  container.querySelectorAll('[data-filled="true"]').length;
const boxes = (container: HTMLElement) => container.querySelectorAll("[data-filled]").length;

describe("StreakCard", () => {
  it("fills one box per day of the current streak, out of the goal", () => {
    const { container } = render(
      <StreakCard
        statuses={statuses([
          ["2026-10-01", "clean"],
          ["2026-10-02", "clean"],
          ["2026-10-03", "clean"],
        ])}
      />,
    );
    expect(filled(container)).toBe(3);
    expect(boxes(container)).toBe(30);
    expect(screen.getByText("3 Days Clean")).toBeTruthy();
    expect(screen.getByText("3 / 30")).toBeTruthy();
  });

  it("empties the boxes when a rule is broken, but keeps the best streak", () => {
    const { container } = render(
      <StreakCard
        statuses={statuses([
          ["2026-10-01", "clean"],
          ["2026-10-02", "clean"],
          ["2026-10-03", "clean"],
          ["2026-10-04", "broken"],
        ])}
      />,
    );
    expect(filled(container)).toBe(0);
    expect(screen.getByText("0 Days Clean")).toBeTruthy();
    expect(screen.getByText("3 Days")).toBeTruthy();
  });

  it("shows more, smaller boxes for a bigger goal", () => {
    const { container } = render(<StreakCard statuses={statuses([["2026-10-01", "clean"]])} />);
    fireEvent.click(screen.getByRole("button", { name: "90" }));
    expect(boxes(container)).toBe(90);
    expect(filled(container)).toBe(1);
  });
});
