import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RuleLogCard } from "@/features/discipline/rule-log-card";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { Trade } from "@/types/trading";

afterEach(cleanup);

const trade = (n: number): Trade => ({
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
  openedAt: new Date(2026, 10, 10, 5, n).toISOString(),
  closedAt: null,
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  lessons: null,
  emotions: ["Calm"],
  reviewedAt: new Date(2026, 10, 10, 6, 0).toISOString(),
  chartNotes: NO_CHART_NOTES,
});

const many = (count: number) => Array.from({ length: count }, (_, i) => trade(count - i));
const rows = () => screen.getAllByRole("button", { name: /^Open the review of/ });

describe("RuleLogCard", () => {
  it("shows every trade when they fit on one page", () => {
    render(<RuleLogCard followed={many(7)} broken={[]} onOpen={vi.fn()} />);
    expect(rows()).toHaveLength(7);
  });

  it("shows only the first 10 trades when there are more", () => {
    render(<RuleLogCard followed={many(25)} broken={[]} onOpen={vi.fn()} />);
    expect(rows()).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Open the review of NQ #25" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Open the review of NQ #15" })).toBeNull();
  });

  it("says so when the tab is empty", () => {
    render(<RuleLogCard followed={many(3)} broken={[]} onOpen={vi.fn()} />);
    expect(screen.getByText("Followed (3)")).toBeTruthy();
    expect(screen.getByText("Broken (0)")).toBeTruthy();
  });
});
