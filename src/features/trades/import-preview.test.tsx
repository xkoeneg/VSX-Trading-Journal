import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ImportPreview } from "@/features/trades/import-preview";
import type { MtTrade } from "@/lib/mt-fields";

afterEach(cleanup);

const trade = (ticket: string, openedAt: Date, pnl: number): MtTrade => ({
  ticket,
  symbol: "NQ",
  side: "Long",
  size: 1,
  openedAt: openedAt.toISOString(),
  closedAt: null,
  entry: 100,
  exit: null,
  stopLoss: null,
  takeProfit: null,
  pnl,
});

const first = trade("1", new Date(2026, 8, 9, 21, 31), 50);
const last = trade("2", new Date(2026, 8, 12, 2, 5), -20);

describe("ImportPreview", () => {
  it("shows when the trades happened (AM / PM), so a wrong broker clock is easy to spot", () => {
    render(
      <ImportPreview
        result={{ trades: [last, first], problems: [] }}
        fresh={[first, last]}
        fixes={0}
        duplicates={0}
      />,
    );
    expect(screen.getByText("Sep 9 · 9:31 PM → Sep 12 · 2:05 AM")).toBeTruthy();
    expect(screen.queryByText("To update")).toBeNull();
  });

  it("shows how many saved trades the file would correct", () => {
    render(
      <ImportPreview
        result={{ trades: [first], problems: [] }}
        fresh={[]}
        fixes={3}
        duplicates={1}
      />,
    );
    expect(screen.getByText("To update")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
  });

  it("explains an empty file", () => {
    render(
      <ImportPreview result={{ trades: [], problems: [] }} fresh={[]} fixes={0} duplicates={0} />,
    );
    expect(screen.getByText(/No closed trades found/)).toBeTruthy();
  });
});
