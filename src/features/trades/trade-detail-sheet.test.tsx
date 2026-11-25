import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TradeDetailSheet } from "@/features/trades/trade-detail-sheet";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { Trade, TradeScreenshot } from "@/types/trading";

const shots: TradeScreenshot[] = [];

vi.mock("@/providers/accounts-provider", () => ({
  useAccounts: () => ({ accounts: [{ id: "acc", name: "Main" }] }),
}));
vi.mock("@/providers/use-journal-colors", () => ({ useJournalColors: () => () => "none" }));
vi.mock("@/providers/use-trade-screenshots", () => ({
  useTradeScreenshots: () => ({ byTrade: new Map([["t1", shots]]) }),
}));
vi.mock("@/features/trades/trade-screenshot", () => ({
  TradeScreenshot: ({ alt }: { alt: string }) => <img alt={alt} />,
}));
vi.mock("@/features/trades/outcome-pill", () => ({ OutcomePill: () => <span>pill</span> }));
vi.mock("@/features/trades/side-pill", () => ({ SidePill: () => <span>side</span> }));
vi.mock("@/components/ui/sheet", () => {
  const Plain = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  const Panel = ({ children }: { children?: ReactNode }) => (
    <div data-testid="side">{children}</div>
  );
  const Text = ({ children }: { children?: ReactNode }) => <p>{children}</p>;
  return { Sheet: Plain, SheetContent: Panel, SheetTitle: Text, SheetDescription: Text };
});

const trade: Trade = {
  id: "t1",
  accountId: "acc",
  tradeNumber: 7,
  symbol: "NQ",
  side: "Short",
  session: "NY",
  setups: [],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: 29415.59,
  exit: 29400,
  stopLoss: 29451.44,
  takeProfit: 29306.99,
  size: 1,
  pnl: -42.49,
  risk: 50,
  openedAt: new Date(2026, 8, 9, 21, 31).toISOString(),
  closedAt: new Date(2026, 8, 9, 21, 34).toISOString(),
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  emotions: [],
  reviewedAt: null,
  lessons: "Wait for the retest",
  chartNotes: NO_CHART_NOTES,
};

const show = (onEdit = vi.fn(), onDelete = vi.fn()) =>
  render(<TradeDetailSheet trade={trade} onClose={vi.fn()} onEdit={onEdit} onDelete={onDelete} />);

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe("TradeDetailSheet", () => {
  it("shows the trade's numbers, time and rules", () => {
    show();
    expect(screen.getByText("−$42.49")).toBeTruthy();
    expect(screen.getByText(/Duration: 3 mins/)).toBeTruthy();
    expect(screen.getByText(/36 pts/)).toBeTruthy();
    expect(screen.getByText("Rules followed")).toBeTruthy();
    expect(screen.getByText("Wait for the retest")).toBeTruthy();
  });

  it("opens in the center, and switches to the side panel and remembers it", () => {
    show();
    expect(screen.queryByTestId("side")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open as side panel" }));
    expect(screen.getByTestId("side")).toBeTruthy();
    cleanup();
    show();
    expect(screen.getByTestId("side")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open in the center" }));
    expect(screen.queryByTestId("side")).toBeNull();
  });

  it("edits and deletes the trade it shows", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    show(onEdit, onDelete);
    fireEvent.click(screen.getByRole("button", { name: "Edit trade" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete trade" }));
    expect(onEdit).toHaveBeenCalledWith(trade);
    expect(onDelete).toHaveBeenCalledWith(trade);
  });

  it("only offers the all-charts board when the trade has pictures, and shows every one", () => {
    show();
    expect(screen.queryByRole("button", { name: "See all charts" })).toBeNull();
    cleanup();
    shots.push(
      { id: "a", tradeId: "t1", timeframe: "result", path: "a.png", position: 0 },
      { id: "b", tradeId: "t1", timeframe: "daily", path: "b.png", position: 1 },
      { id: "c", tradeId: "t1", timeframe: "4h", path: "c.png", position: 2 },
    );
    show();
    expect(screen.getAllByAltText("NQ 4H chart")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "See all charts" }));
    expect(screen.getAllByAltText("NQ 4H chart")).toHaveLength(2);
    expect(screen.getAllByAltText("NQ Daily chart")).toHaveLength(2);
    shots.length = 0;
  });
});
