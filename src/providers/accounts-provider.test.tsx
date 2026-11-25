import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteAccount, deletePayout, insertAccount, insertPayout } from "@/lib/supabase/queries";
import { removeScreenshotsQuietly } from "@/lib/supabase/storage";
import { AccountsProvider, useAccounts } from "@/providers/accounts-provider";
import { useTrades } from "@/providers/trades-provider";
import { queryWrapper, seededQueryClient, TEST_USER_ID } from "@/test/provider-test-utils";
import type { AccountRecord, NewAccount, Payout } from "@/types/account";
import type { Trade, TradeScreenshot } from "@/types/trading";

// No network: the user is "signed in" and every database call is a spy.
vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock("@/lib/supabase/queries", async () => (await import("@/test/fake-db")).queriesMock);
vi.mock("@/lib/supabase/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage")>()),
  removeScreenshotsQuietly: vi.fn(() => Promise.resolve()),
}));

const newAccount = (over: Partial<NewAccount> = {}): NewAccount => ({
  name: "Main",
  accountNumber: null,
  firm: "FTMO",
  plan: null,
  type: "Eval",
  market: "CFD",
  startingBalance: 10_000,
  liquidationLevel: null,
  profitTarget: null,
  dailyLossLimit: null,
  dailyResetHour: 5,
  violated: false,
  trailingDrawdown: false,
  ...over,
});

const record = (id: string, name: string): AccountRecord => ({ id, ...newAccount({ name }) });

const trade = (id: string, accountId: string): Trade => ({
  id,
  accountId,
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
});

const payout = (over: Partial<Payout> = {}): Payout => ({
  id: "p1",
  accountId: "a1",
  amount: 100,
  mode: "deduct",
  paidAt: "2025-09-23T10:00:00.000Z",
  note: null,
  ...over,
});

function setup(
  seed: {
    accounts?: AccountRecord[];
    trades?: Trade[];
    payouts?: Payout[];
    screenshots?: TradeScreenshot[];
  } = {},
) {
  const client = seededQueryClient(seed);
  const hook = renderHook(() => ({ ...useAccounts(), ...useTrades() }), {
    wrapper: queryWrapper(client, ({ children }) => (
      <AccountsProvider>{children}</AccountsProvider>
    )),
  });
  return { client, ...hook };
}

describe("AccountsProvider", () => {
  beforeEach(() => vi.clearAllMocks());

  it("adds an account that starts at its starting balance, and saves it", async () => {
    const { result } = setup();
    let added!: ReturnType<typeof result.current.addAccount>;
    act(() => {
      added = result.current.addAccount(newAccount({ startingBalance: 25_000 }));
    });
    expect(added.balance).toBe(25_000);
    await waitFor(() => expect(result.current.accounts).toHaveLength(1));
    expect(insertAccount).toHaveBeenCalledWith(expect.objectContaining({ id: added.id }));
  });

  it("gives every new account a unique id", async () => {
    const { result } = setup();
    act(() => {
      result.current.addAccount(newAccount());
      result.current.addAccount(newAccount());
    });
    await waitFor(() => expect(result.current.accounts).toHaveLength(2));
    expect(new Set(result.current.accounts.map((a) => a.id)).size).toBe(2);
  });

  it("derives each balance from the account's trades", () => {
    const { result } = setup({
      accounts: [record("a1", "One")],
      trades: [trade("t1", "a1"), trade("t2", "a1")],
    });
    expect(result.current.accounts[0]?.balance).toBe(10_100);
  });

  it("shows every account by default and can narrow to one", async () => {
    const { result } = setup({ accounts: [record("a1", "One"), record("a2", "Two")] });
    expect(result.current.allAccountsSelected).toBe(true);
    expect(result.current.selectedAccountIds).toEqual(["a1", "a2"]);
    expect(result.current.visibleAccounts).toHaveLength(2);

    act(() => result.current.setSelectedAccountIds(["a2"]));
    await waitFor(() => expect(result.current.visibleAccounts.map((a) => a.id)).toEqual(["a2"]));
    expect(result.current.allAccountsSelected).toBe(false);
  });

  it("can show several accounts at once, in list order", async () => {
    const { result } = setup({
      accounts: [record("a1", "One"), record("a2", "Two"), record("a3", "Three")],
    });
    act(() => result.current.setSelectedAccountIds(["a3", "a1"]));
    await waitFor(() => expect(result.current.selectedAccountIds).toEqual(["a1", "a3"]));
    expect(result.current.visibleAccounts.map((a) => a.id)).toEqual(["a1", "a3"]);
    expect(result.current.allAccountsSelected).toBe(false);
  });

  it("treats none, or every account, as all accounts", async () => {
    const { result } = setup({ accounts: [record("a1", "One"), record("a2", "Two")] });
    act(() => result.current.setSelectedAccountIds(["a1"]));
    await waitFor(() => expect(result.current.allAccountsSelected).toBe(false));
    act(() => result.current.setSelectedAccountIds([]));
    await waitFor(() => expect(result.current.allAccountsSelected).toBe(true));
    act(() => result.current.setSelectedAccountIds(["a1"]));
    await waitFor(() => expect(result.current.allAccountsSelected).toBe(false));
    act(() => result.current.setSelectedAccountIds(["a1", "a2", "nope"]));
    await waitFor(() => expect(result.current.allAccountsSelected).toBe(true));
  });

  it("shows a new account, also when the filter is narrowed", async () => {
    const { result } = setup({ accounts: [record("a1", "One"), record("a2", "Two")] });
    act(() => {
      result.current.addAccount(newAccount());
    });
    await waitFor(() => expect(result.current.selectedAccountIds).toHaveLength(3));
    expect(result.current.allAccountsSelected).toBe(true);

    act(() => result.current.setSelectedAccountIds(["a1"]));
    let added!: ReturnType<typeof result.current.addAccount>;
    act(() => {
      added = result.current.addAccount(newAccount());
    });
    await waitFor(() => expect(result.current.selectedAccountIds).toEqual(["a1", added.id]));
    expect(result.current.allAccountsSelected).toBe(false);
  });

  it("removes an account by id, with its trades, and tells the database", async () => {
    const { result } = setup({
      accounts: [record("a1", "One"), record("a2", "Two")],
      trades: [trade("t1", "a1"), trade("t2", "a2")],
    });
    act(() => result.current.removeAccount("a1"));
    await waitFor(() => expect(result.current.accounts.map((a) => a.id)).toEqual(["a2"]));
    await waitFor(() => expect(result.current.trades.map((t) => t.id)).toEqual(["t2"]));
    expect(deleteAccount).toHaveBeenCalledWith("a1");
  });

  it("deletes the screenshot files of a removed account's trades", async () => {
    const file = `${TEST_USER_ID}/shot.png`;
    const { result } = setup({
      accounts: [record("a1", "One"), record("a2", "Two")],
      trades: [trade("t1", "a1"), trade("t2", "a2")],
      screenshots: [
        { id: "s1", tradeId: "t1", timeframe: "result", path: file, position: 0 },
        {
          id: "s2",
          tradeId: "t2",
          timeframe: "result",
          path: `${TEST_USER_ID}/other.png`,
          position: 0,
        },
      ],
    });
    act(() => result.current.removeAccount("a1"));
    await waitFor(() => expect(removeScreenshotsQuietly).toHaveBeenCalledWith([file]));
  });

  it("goes back to all accounts when the only selected account is removed", async () => {
    const { result } = setup({ accounts: [record("a1", "One"), record("a2", "Two")] });
    act(() => result.current.setSelectedAccountIds(["a1"]));
    act(() => result.current.removeAccount("a1"));
    await waitFor(() => expect(result.current.selectedAccountIds).toEqual(["a2"]));
    expect(result.current.allAccountsSelected).toBe(true);
  });

  it("keeps the other selected accounts when one of them is removed", async () => {
    const { result } = setup({
      accounts: [record("a1", "One"), record("a2", "Two"), record("a3", "Three")],
    });
    act(() => result.current.setSelectedAccountIds(["a1", "a2"]));
    act(() => result.current.removeAccount("a2"));
    await waitFor(() => expect(result.current.accounts.map((a) => a.id)).toEqual(["a1", "a3"]));
    expect(result.current.selectedAccountIds).toEqual(["a1"]);
    expect(result.current.allAccountsSelected).toBe(false);
  });

  it("keeps the filter when an account that isn't shown is removed", async () => {
    const { result } = setup({
      accounts: [record("a1", "One"), record("a2", "Two"), record("a3", "Three")],
    });
    act(() => result.current.setSelectedAccountIds(["a1"]));
    act(() => result.current.removeAccount("a3"));
    await waitFor(() => expect(result.current.accounts.map((a) => a.id)).toEqual(["a1", "a2"]));
    expect(result.current.selectedAccountIds).toEqual(["a1"]);
  });

  it("subtracts a deduct payout from the balance", () => {
    const { result } = setup({
      accounts: [record("a1", "One")],
      trades: [trade("t1", "a1")],
      payouts: [payout({ amount: 30 })],
    });
    expect(result.current.accounts[0]?.balance).toBe(10_020);
  });

  it("starts a new cycle at the starting balance after a reset payout", () => {
    const { result } = setup({
      accounts: [record("a1", "One")],
      trades: [trade("t1", "a1")], // 2025-09-22, before the reset
      payouts: [payout({ mode: "reset", amount: 500 })],
    });
    expect(result.current.accounts[0]?.balance).toBe(10_000);
  });

  it("adds a payout on screen and saves it", async () => {
    const { result } = setup({ accounts: [record("a1", "One")], trades: [trade("t1", "a1")] });
    act(() => {
      result.current.addPayout({
        accountId: "a1",
        amount: 25,
        mode: "deduct",
        paidAt: "2025-09-24T10:00:00.000Z",
        note: "1st",
      });
    });
    await waitFor(() => expect(result.current.accounts[0]?.balance).toBe(10_025));
    expect(insertPayout).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: "a1", amount: 25 }),
    );
  });

  it("clears the violated flag when a reset payout is recorded", async () => {
    const { result } = setup({ accounts: [{ ...record("a1", "One"), violated: true }] });
    act(() => {
      result.current.addPayout({
        accountId: "a1",
        amount: 0,
        mode: "reset",
        paidAt: "2025-09-24T10:00:00.000Z",
        note: null,
      });
    });
    await waitFor(() => expect(result.current.accounts[0]?.violated).toBe(false));
  });

  it("keeps the violated flag after a deduct payout", async () => {
    const { result } = setup({ accounts: [{ ...record("a1", "One"), violated: true }] });
    act(() => {
      result.current.addPayout({
        accountId: "a1",
        amount: 10,
        mode: "deduct",
        paidAt: "2025-09-24T10:00:00.000Z",
        note: null,
      });
    });
    await waitFor(() => expect(result.current.payouts).toHaveLength(1));
    expect(result.current.accounts[0]?.violated).toBe(true);
  });

  it("deleting a payout brings the balance back and tells the database", async () => {
    const { result } = setup({
      accounts: [record("a1", "One")],
      payouts: [payout({ amount: 40 })],
    });
    expect(result.current.accounts[0]?.balance).toBe(9_960);
    act(() => result.current.removePayout("p1"));
    await waitFor(() => expect(result.current.accounts[0]?.balance).toBe(10_000));
    expect(deletePayout).toHaveBeenCalledWith("p1");
  });

  it("drops a removed account's payouts", async () => {
    const { result } = setup({ accounts: [record("a1", "One")], payouts: [payout()] });
    act(() => result.current.removeAccount("a1"));
    await waitFor(() => expect(result.current.payouts).toHaveLength(0));
  });
});
