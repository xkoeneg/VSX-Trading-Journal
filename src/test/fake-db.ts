import { vi } from "vitest";
import type { AccountRecord, Payout } from "@/types/account";
import type { JournalOption, Trade, TradeScreenshot } from "@/types/trading";

/**
 * A tiny in-memory stand-in for the Supabase tables, so provider tests can run without a network.
 * After every save the providers re-read the database: this fake answers like the real one would
 * (and deletes an account's trades and payouts together with the account, like the foreign keys do).
 */
export const fakeDb: {
  accounts: AccountRecord[];
  trades: Trade[];
  payouts: Payout[];
  journalOptions: JournalOption[];
  screenshots: TradeScreenshot[];
} = {
  accounts: [],
  trades: [],
  payouts: [],
  journalOptions: [],
  screenshots: [],
};

const newestFirst = (a: Trade, b: Trade) => b.openedAt.localeCompare(a.openedAt);

/** Replacement for `@/lib/supabase/queries`: use inside `vi.mock`. */
export const queriesMock = {
  fetchAccounts: vi.fn(() => Promise.resolve([...fakeDb.accounts])),
  fetchTrades: vi.fn(() => Promise.resolve([...fakeDb.trades].sort(newestFirst))),
  fetchPayouts: vi.fn(() =>
    Promise.resolve([...fakeDb.payouts].sort((a, b) => b.paidAt.localeCompare(a.paidAt))),
  ),
  insertAccount: vi.fn((account: AccountRecord) => {
    fakeDb.accounts.push(account);
    return Promise.resolve();
  }),
  updateAccountRow: vi.fn((account: AccountRecord) => {
    fakeDb.accounts = fakeDb.accounts.map((a) => (a.id === account.id ? account : a));
    return Promise.resolve();
  }),
  deleteAccount: vi.fn((id: string) => {
    fakeDb.accounts = fakeDb.accounts.filter((a) => a.id !== id);
    const gone = new Set(fakeDb.trades.filter((t) => t.accountId === id).map((t) => t.id));
    fakeDb.screenshots = fakeDb.screenshots.filter((s) => !gone.has(s.tradeId));
    fakeDb.trades = fakeDb.trades.filter((t) => t.accountId !== id);
    fakeDb.payouts = fakeDb.payouts.filter((p) => p.accountId !== id);
    return Promise.resolve();
  }),
  insertTrades: vi.fn((trades: Trade[]) => {
    fakeDb.trades.push(...trades);
    return Promise.resolve();
  }),
  updateTradeRow: vi.fn((trade: Trade) => {
    fakeDb.trades = fakeDb.trades.map((t) => (t.id === trade.id ? trade : t));
    return Promise.resolve();
  }),
  deleteTrades: vi.fn((ids: string[]) => {
    fakeDb.screenshots = fakeDb.screenshots.filter((s) => !ids.includes(s.tradeId));
    fakeDb.trades = fakeDb.trades.filter((t) => !ids.includes(t.id));
    return Promise.resolve();
  }),
  insertPayout: vi.fn((payout: Payout) => {
    fakeDb.payouts.push(payout);
    return Promise.resolve();
  }),
  deletePayout: vi.fn((id: string) => {
    fakeDb.payouts = fakeDb.payouts.filter((p) => p.id !== id);
    return Promise.resolve();
  }),
  fetchTradeScreenshots: vi.fn(() => Promise.resolve([...fakeDb.screenshots])),
  insertTradeScreenshots: vi.fn((shots: TradeScreenshot[]) => {
    fakeDb.screenshots.push(...shots);
    return Promise.resolve();
  }),
  updateScreenshotPositions: vi.fn((moves: { id: string; position: number }[]) => {
    fakeDb.screenshots = fakeDb.screenshots.map((s) => {
      const move = moves.find((m) => m.id === s.id);
      return move ? { ...s, position: move.position } : s;
    });
    return Promise.resolve();
  }),
  deleteTradeScreenshots: vi.fn((ids: string[]) => {
    fakeDb.screenshots = fakeDb.screenshots.filter((s) => !ids.includes(s.id));
    return Promise.resolve();
  }),
  fetchJournalOptions: vi.fn(() => Promise.resolve([...fakeDb.journalOptions])),
  insertJournalOption: vi.fn((option: JournalOption) => {
    fakeDb.journalOptions.push(option);
    return Promise.resolve();
  }),
  updateJournalOptions: vi.fn((options: JournalOption[]) => {
    for (const o of options) {
      fakeDb.journalOptions = fakeDb.journalOptions.map((x) => (x.id === o.id ? o : x));
    }
    return Promise.resolve();
  }),
  deleteJournalOption: vi.fn((id: string) => {
    fakeDb.journalOptions = fakeDb.journalOptions.filter((o) => o.id !== id);
    return Promise.resolve();
  }),
};
