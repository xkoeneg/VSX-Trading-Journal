import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewDialog } from "@/features/discipline/review-dialog";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { Trade } from "@/types/trading";

const updateTrade = vi.fn();
let journal: Trade[] = [];

vi.mock("@/providers/accounts-provider", () => ({
  useAccounts: () => ({ accounts: [{ id: "acc", name: "Main" }] }),
}));
vi.mock("@/providers/trades-provider", () => ({
  useTrades: () => ({ trades: journal, updateTrade }),
}));
vi.mock("@/providers/use-journal-colors", () => ({ useJournalColors: () => () => "none" }));
vi.mock("@/providers/use-trade-screenshots", () => ({
  useTradeScreenshots: () => ({ byTrade: new Map() }),
}));
vi.mock("@/features/trades/trade-screenshot", () => ({
  TradeScreenshot: ({ alt }: { alt: string }) => <img alt={alt} />,
}));
// The real pick-lists need the journal options and a popover; a plain button stands in.
vi.mock("@/features/discipline/review-pick", () => ({
  ReviewPick: ({ kind, onChange }: { kind: string; onChange: (values: string[]) => void }) => (
    <button type="button" onClick={() => onChange(["Calm"])}>
      pick {kind}
    </button>
  ),
}));

const trade = (over: Partial<Trade> = {}): Trade => ({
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
  emotions: ["Calm"],
  reviewedAt: new Date(2026, 8, 9, 22, 0).toISOString(),
  lessons: "Wait for the retest",
  chartNotes: NO_CHART_NOTES,
  ...over,
});

function show(t: Trade, onOpenTrade?: (t: Trade) => void) {
  journal = [t];
  const onOpenChange = vi.fn();
  render(<ReviewDialog open onOpenChange={onOpenChange} trade={t} onOpenTrade={onOpenTrade} />);
  return onOpenChange;
}

beforeEach(() => updateTrade.mockClear());
afterEach(cleanup);

describe("ReviewDialog", () => {
  it("opens a reviewed trade as a read view with the whole review", () => {
    show(trade());
    expect(screen.getByText("Rules followed")).toBeTruthy();
    expect(screen.getByText("Calm")).toBeTruthy();
    expect(screen.getByText("No mistakes logged")).toBeTruthy();
    expect(screen.getByText("Wait for the retest")).toBeTruthy();
    expect(screen.getByText(/^Reviewed /)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Edit review/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Save review/ })).toBeNull();
  });

  it("shows the trade beside the review", () => {
    show(trade());
    expect(screen.getByText("−$42.49")).toBeTruthy();
    expect(screen.getByText(/Duration: 3 mins/)).toBeTruthy();
  });

  it("edits in place and goes back to the read view on Cancel edit", () => {
    show(trade());
    fireEvent.click(screen.getByRole("button", { name: /Edit review/ }));
    expect(screen.getByRole("button", { name: /Save review/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Edit review/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
    expect(screen.getByRole("button", { name: /Edit review/ })).toBeTruthy();
    expect(updateTrade).not.toHaveBeenCalled();
  });

  it("opens a pending trade straight in the editor, and saving closes it", () => {
    const onOpenChange = show(
      trade({ rules: null, emotions: [], reviewedAt: null, lessons: null }),
    );
    const save = screen.getByRole("button", { name: /Save review/ }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /Rule followed/ }));
    fireEvent.click(screen.getByRole("button", { name: "pick emotion" }));
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    expect(updateTrade).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ rules: "followed", emotions: ["Calm"] }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes and opens the full trade from its button", () => {
    const onOpenTrade = vi.fn();
    const t = trade();
    const onOpenChange = show(t, onOpenTrade);
    fireEvent.click(screen.getByRole("button", { name: /Open the full trade/ }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onOpenTrade).toHaveBeenCalledWith(t);
  });
});
