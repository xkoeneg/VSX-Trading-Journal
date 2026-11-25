import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CalendarGrid } from "@/features/calendar/calendar-grid";
import { buildMonth } from "@/lib/calendar";
import type { Trade } from "@/types/trading";

const t: Trade = {
  id: "1",
  accountId: "acc",
  tradeNumber: 1,
  symbol: "NQ",
  side: "Long",
  session: null,
  setups: [],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: 100,
  exit: null,
  stopLoss: null,
  takeProfit: null,
  size: 1,
  pnl: 1234.5,
  risk: null,
  openedAt: new Date(2026, 9, 5, 12).toISOString(),
  closedAt: null,
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  emotions: [],
  reviewedAt: null,
  lessons: null,
  chartNotes: NO_CHART_NOTES,
};

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, "matchMedia");
});

const setPhone = (phone: boolean) =>
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({ matches: phone }),
  });

describe("CalendarGrid", () => {
  it("shows the weekday header, the day numbers and the P&L of a traded day", () => {
    const weeks = buildMonth([t], { year: 2026, month: 9 });
    const { container } = render(<CalendarGrid weeks={weeks} today="2026-10-29" />);
    const text = container.textContent ?? "";
    expect(text).toContain("Sun");
    expect(text).toContain("31");
    expect(text).toContain("+$1.2K");
    expect(text).toContain("+$1,234.50");
    const titles = Array.from(container.querySelectorAll("[title]"), (el) =>
      el.getAttribute("title"),
    );
    expect(titles).toContain("2026-10-05: +$1,234.50 · 1 trade");
  });

  it("on a phone, tapping a traded day shows its full amount in a small window", () => {
    setPhone(true);
    const weeks = buildMonth([t], { year: 2026, month: 9 });
    render(<CalendarGrid weeks={weeks} today="2026-10-29" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByTitle("2026-10-05: +$1,234.50 · 1 trade"));
    expect(screen.getByRole("dialog").textContent).toContain("+$1,234.50");
  });

  it("on bigger screens, a tap does not open anything", () => {
    setPhone(false);
    const weeks = buildMonth([t], { year: 2026, month: 9 });
    render(<CalendarGrid weeks={weeks} today="2026-10-29" />);
    fireEvent.click(screen.getByTitle("2026-10-05: +$1,234.50 · 1 trade"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
