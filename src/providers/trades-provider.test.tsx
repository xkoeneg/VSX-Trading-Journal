import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteTrades, fetchTrades, insertTrades, updateTradeRow } from "@/lib/supabase/queries";
import { removeScreenshotsQuietly } from "@/lib/supabase/storage";
import { TradesProvider, useTrades } from "@/providers/trades-provider";
import { queryWrapper, seededQueryClient, TEST_USER_ID } from "@/test/provider-test-utils";
import type { NewTrade, Trade, TradeScreenshot } from "@/types/trading";

// No network: the user is "signed in" and every database call is a spy.
vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock("@/lib/supabase/queries", async () => (await import("@/test/fake-db")).queriesMock);
vi.mock("@/lib/supabase/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage")>()),
  removeScreenshotsQuietly: vi.fn(() => Promise.resolve()),
}));

const input = (over: Partial<NewTrade> = {}): NewTrade => ({
  accountId: "a1",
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
  pnl: 50,
  risk: null,
  openedAt: "2025-09-22T10:00:00.000Z",
  closedAt: null,
  notes: null,
  rules: "followed",
  mistakesAnalysis: null,
  emotions: [],
  reviewedAt: null,
  lessons: null,
  chartNotes: NO_CHART_NOTES,
  ...over,
});

const stored = (id: string, over: Partial<NewTrade> = {}): Trade => ({ id, ...input(over) });

function setup(trades: Trade[] = [], screenshots: TradeScreenshot[] = []) {
  const client = seededQueryClient({ trades, screenshots });
  const hook = renderHook(() => useTrades(), {
    wrapper: queryWrapper(client, ({ children }) => <TradesProvider>{children}</TradesProvider>),
  });
  return { client, ...hook };
}

describe("TradesProvider", () => {
  beforeEach(() => vi.clearAllMocks());

  it("starts empty and keeps trades newest first", async () => {
    const { result } = setup();
    expect(result.current.trades).toEqual([]);

    act(() => {
      result.current.addTrade(input({ symbol: "OLD", openedAt: "2025-01-01T10:00:00.000Z" }));
      result.current.addTrade(input({ symbol: "NEW", openedAt: "2025-03-01T10:00:00.000Z" }));
    });
    await waitFor(() => expect(result.current.trades.map((t) => t.symbol)).toEqual(["NEW", "OLD"]));
  });

  it("saves an added trade to the database", async () => {
    const { result } = setup();
    let added!: Trade;
    act(() => {
      added = result.current.addTrade(input());
    });
    await waitFor(() => expect(insertTrades).toHaveBeenCalledWith([added]));
  });

  it("adds many trades at once and says how many", async () => {
    const { result } = setup();
    let count = 0;
    act(() => {
      count = result.current.addTrades([input(), input({ symbol: "ES" })]);
    });
    expect(count).toBe(2);
    await waitFor(() => expect(result.current.trades).toHaveLength(2));
  });

  it("takes an unsaved trade back off the screen when saving fails", async () => {
    vi.mocked(insertTrades).mockRejectedValueOnce(new Error("offline"));
    const { result } = setup();
    act(() => {
      result.current.addTrade(input());
    });
    // The save was tried, failed, and the re-read of the database (which has no such trade)
    // brings the screen back to the truth.
    await waitFor(() => expect(insertTrades).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.trades).toHaveLength(0));
    expect(fetchTrades).toHaveBeenCalled();
  });

  it("updates a trade in place, keeping its id, and re-sorts when the date changes", async () => {
    const { result } = setup([
      stored("t2", { symbol: "B", openedAt: "2025-02-01T10:00:00.000Z" }),
      stored("t1", { symbol: "A", openedAt: "2025-01-01T10:00:00.000Z" }),
    ]);

    act(() => {
      result.current.updateTrade(
        "t1",
        input({ symbol: "A2", openedAt: "2025-03-01T10:00:00.000Z" }),
      );
    });
    await waitFor(() =>
      expect(result.current.trades.map((t) => [t.id, t.symbol])).toEqual([
        ["t1", "A2"],
        ["t2", "B"],
      ]),
    );
    await waitFor(() => expect(updateTradeRow).toHaveBeenCalledTimes(1));
  });

  it("removes only the trades with the given ids, and their screenshot files", async () => {
    const { result } = setup(
      [
        stored("t3", { openedAt: "2025-03-01T10:00:00.000Z" }),
        stored("t2", { openedAt: "2025-02-01T10:00:00.000Z" }),
        stored("t1", { openedAt: "2025-01-01T10:00:00.000Z" }),
      ],
      [
        {
          id: "s1",
          tradeId: "t3",
          timeframe: "result",
          path: `${TEST_USER_ID}/c.png`,
          position: 0,
        },
        {
          id: "s2",
          tradeId: "t2",
          timeframe: "daily",
          path: `${TEST_USER_ID}/keep.png`,
          position: 0,
        },
      ],
    );
    act(() => result.current.removeTrades(["t3", "t1"]));
    await waitFor(() => expect(result.current.trades.map((t) => t.id)).toEqual(["t2"]));
    await waitFor(() => expect(deleteTrades).toHaveBeenCalledWith(["t3", "t1"]));
    await waitFor(() =>
      expect(removeScreenshotsQuietly).toHaveBeenCalledWith([`${TEST_USER_ID}/c.png`]),
    );
  });

  it("drops every trade of a removed account from the screen", async () => {
    const { result } = setup([
      stored("t3", { accountId: "a2" }),
      stored("t2", { accountId: "a1" }),
      stored("t1", { accountId: "a2" }),
    ]);
    act(() => result.current.removeAccountTrades("a2"));
    await waitFor(() => expect(result.current.trades.map((t) => t.id)).toEqual(["t2"]));
  });
});
