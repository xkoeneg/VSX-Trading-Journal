import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PendingReviewCard } from "@/features/discipline/pending-review-card";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { Trade } from "@/types/trading";

afterEach(cleanup);

const trade = (id: string, tradeNumber: number, pnl: number): Trade => ({
  id,
  accountId: "a1",
  tradeNumber,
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
  pnl,
  risk: null,
  openedAt: new Date(new Date().getFullYear(), 8, 9, 21, 31).toISOString(),
  closedAt: new Date(new Date().getFullYear(), 8, 9, 21, 34).toISOString(),
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  lessons: null,
  emotions: [],
  reviewedAt: null,
  chartNotes: NO_CHART_NOTES,
});

const first = trade("t1", 2, -1.23);
const second = trade("t2", 1, 4.5);

describe("PendingReviewCard", () => {
  it("lists the pending trades with their time in AM / PM", () => {
    render(
      <PendingReviewCard
        trades={[first, second]}
        accountName={() => "Main"}
        onReview={vi.fn()}
        onPreview={vi.fn()}
      />,
    );
    expect(screen.getByText("Review 2 pending trades")).toBeTruthy();
    expect(screen.getAllByText("Sep 9 · 9:31 PM – 9:34 PM")).toHaveLength(2);
    expect(screen.getByText("−$1.23")).toBeTruthy();
    expect(screen.getByText("+$4.50")).toBeTruthy();
  });

  it("starts with the first trade from the big button and with the row's own trade from its Review button", () => {
    const onReview = vi.fn();
    render(
      <PendingReviewCard
        trades={[first, second]}
        accountName={() => "Main"}
        onReview={onReview}
        onPreview={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Review 2 pending trades"));
    expect(onReview).toHaveBeenLastCalledWith(first);
    fireEvent.click(screen.getAllByRole("button", { name: "Review" })[1] as HTMLElement);
    expect(onReview).toHaveBeenLastCalledWith(second);
  });

  it("says so when there is nothing to review", () => {
    render(
      <PendingReviewCard
        trades={[]}
        accountName={() => ""}
        onReview={vi.fn()}
        onPreview={vi.fn()}
      />,
    );
    expect(screen.getByText("Nothing to review")).toBeTruthy();
  });

  it("previews the trade of the row whose eye button is clicked", () => {
    const onPreview = vi.fn();
    render(
      <PendingReviewCard
        trades={[first, second]}
        accountName={() => "Main"}
        onReview={vi.fn()}
        onPreview={onPreview}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Preview NQ #1" }));
    expect(onPreview).toHaveBeenCalledWith(second);
  });
});
