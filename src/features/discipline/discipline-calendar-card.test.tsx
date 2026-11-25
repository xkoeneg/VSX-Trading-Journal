import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DisciplineCalendarCard } from "@/features/discipline/discipline-calendar-card";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { dayStatuses } from "@/lib/discipline";
import type { Trade } from "@/types/trading";

// The popover (Radix) measures itself with ResizeObserver, which jsdom doesn't have.
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const trade = (n: number, day: number, over: Partial<Trade> = {}): Trade => ({
  id: `t${n}`,
  accountId: "a1",
  tradeNumber: n,
  symbol: "NQ",
  side: "Long",
  session: null,
  setups: [],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: null,
  exit: null,
  stopLoss: null,
  takeProfit: null,
  size: null,
  pnl: 10,
  risk: null,
  openedAt: new Date(2026, 9, day, 10, n).toISOString(),
  closedAt: null,
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  lessons: null,
  emotions: ["Calm"],
  reviewedAt: new Date(2026, 9, day, 20, 0).toISOString(),
  chartNotes: NO_CHART_NOTES,
  ...over,
});

function setup(onOpenTrade?: (t: Trade) => void) {
  const trades = [
    trade(2, 12),
    trade(1, 12, { rules: "broken", pnl: -30 }),
    trade(3, 14, { emotions: [], reviewedAt: null }),
  ];
  render(
    <DisciplineCalendarCard
      trades={trades}
      statuses={dayStatuses(trades)}
      accountName={() => "Main"}
      onOpenTrade={onOpenTrade}
    />,
  );
}

describe("DisciplineCalendarCard day popup", () => {
  it("opens a coloured day and lists every trade of that day, oldest first", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /^October 12, 2026/ }));
    const popup = screen.getByRole("dialog");
    expect(within(popup).getByText("2 trades")).toBeTruthy();
    expect(within(popup).getByText("1 rule broken")).toBeTruthy();
    const rows = within(popup).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain("#1");
    expect(rows[1]?.textContent).toContain("#2");
    expect(within(popup).getAllByText("· Main")).toHaveLength(2);
  });

  it("shows a day that is still pending", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /^October 14, 2026/ }));
    expect(within(screen.getByRole("dialog")).getByText("1 pending")).toBeTruthy();
  });

  it("opens the review of a trade clicked in the popup, and closes the popup", () => {
    const onOpenTrade = vi.fn();
    setup(onOpenTrade);
    fireEvent.click(screen.getByRole("button", { name: /^October 12, 2026/ }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Open the review of NQ #2" }),
    );
    expect(onOpenTrade).toHaveBeenCalledTimes(1);
    expect(onOpenTrade.mock.calls[0]?.[0]).toMatchObject({ id: "t2", tradeNumber: 2 });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves a day without trades as a plain box", () => {
    setup();
    expect(screen.queryByRole("button", { name: /^October 13, 2026/ })).toBeNull();
    expect(screen.getByText("13")).toBeTruthy();
  });
});
