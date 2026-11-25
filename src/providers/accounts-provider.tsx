import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Splash } from "@/components/common/splash";
import { Button } from "@/components/ui/button";
import { accountBalance, accountFloor } from "@/lib/account";
import {
  accountsKey,
  accountsQuery,
  payoutsKey,
  payoutsQuery,
  screenshotsKey,
  tradesKey,
  tradesQuery,
} from "@/lib/supabase/query-options";
import {
  deleteAccount,
  deletePayout,
  insertAccount,
  insertPayout,
  updateAccountRow,
} from "@/lib/supabase/queries";
import { removeScreenshotsQuietly, screenshotPaths } from "@/lib/supabase/storage";
import { useUser } from "@/providers/auth-provider";
import { TradesProvider, useTrades } from "@/providers/trades-provider";
import { useWriter } from "@/providers/use-writer";
import type { Account, AccountRecord, NewAccount, NewPayout, Payout } from "@/types/account";
import type { Trade, TradeScreenshot } from "@/types/trading";

interface AccountsContextValue {
  /** Every account, with its balance derived from its trades. */
  accounts: Account[];
  /**
   * Ids of the accounts the top-bar filter shows: every account, or the few the user ticked (in
   * list order). At least one while there are accounts. Pages read it to filter.
   */
  selectedAccountIds: string[];
  /** True while the filter shows every account (a newly added account then shows up by itself). */
  allAccountsSelected: boolean;
  /** Narrows the filter to these accounts. Unknown ids are ignored; none, or all of them, = all accounts. */
  setSelectedAccountIds: (ids: string[]) => void;
  /** The accounts the filter currently shows. */
  visibleAccounts: Account[];
  /** Adds an account (starts at its starting balance) and returns it. */
  addAccount: (input: NewAccount) => Account;
  /** Replaces an account's details (name, number, limits…). Its balance is still derived from its trades. */
  updateAccount: (id: string, input: NewAccount) => void;
  /** Removes an account and its trades. If it was the selected filter, the filter goes back to "all". */
  removeAccount: (id: string) => void;
  /** Every payout, newest first. */
  payouts: Payout[];
  /**
   * Records a payout. A "reset" payout starts a new cycle for the account (balance back to the starting
   * balance, "violated" flag cleared); a "deduct" payout is subtracted from the balance.
   */
  addPayout: (input: NewPayout) => Payout;
  /** Deletes a payout (the account's balance and cycle are worked out again without it). */
  removePayout: (id: string) => void;
}

const AccountsContext = createContext<AccountsContextValue | null>(null);

/**
 * App-wide data provider: loads the signed-in user's accounts and trades from Supabase (both at
 * once), then provides accounts + the selected-account filter, and (inside it) the trades.
 * Children only render once the data is here, so no page ever flashes an empty state while loading.
 * Mounted under <AuthGate>, i.e. only while someone is signed in.
 */
export function AccountsProvider({ children }: { children: ReactNode }) {
  const userId = useUser().id;
  const accountsQ = useQuery(accountsQuery(userId));
  const tradesQ = useQuery(tradesQuery(userId));
  const payoutsQ = useQuery(payoutsQuery(userId));

  // A failed background refresh keeps the old data on screen: only a failed first load is an error.
  const failed =
    (accountsQ.isError && accountsQ.data === undefined) ||
    (tradesQ.isError && tradesQ.data === undefined) ||
    (payoutsQ.isError && payoutsQ.data === undefined);
  if (failed) {
    return (
      <Splash title="Couldn't load your journal" description="Check your connection and try again.">
        <Button
          onClick={() => {
            void accountsQ.refetch();
            void tradesQ.refetch();
            void payoutsQ.refetch();
          }}
        >
          Try again
        </Button>
      </Splash>
    );
  }
  if (accountsQ.data === undefined || tradesQ.data === undefined || payoutsQ.data === undefined) {
    return <Splash description="Loading your journal…" />;
  }

  return (
    <TradesProvider>
      <AccountsState>{children}</AccountsState>
    </TradesProvider>
  );
}

const NO_ACCOUNTS: AccountRecord[] = [];
const NO_PAYOUTS: Payout[] = [];
const newestFirst = (a: Payout, b: Payout) => b.paidAt.localeCompare(a.paidAt);

function AccountsState({ children }: { children: ReactNode }) {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { trades, removeAccountTrades } = useTrades();
  const { data: records = NO_ACCOUNTS } = useQuery(accountsQuery(userId));
  const { data: payouts = NO_PAYOUTS } = useQuery(payoutsQuery(userId));
  // The ticked accounts; null = no narrowing, i.e. every account (also the ones added later).
  const [picked, setPicked] = useState<string[] | null>(null);
  const key = useMemo(() => accountsKey(userId), [userId]);
  const payoutKey = useMemo(() => payoutsKey(userId), [userId]);

  const accounts = useMemo<Account[]>(
    () =>
      records.map((r) => ({
        ...r,
        balance: accountBalance(r, trades, payouts),
        liquidationFloor: accountFloor(r, trades, payouts),
      })),
    [records, trades, payouts],
  );

  const addAccount = useCallback(
    (input: NewAccount) => {
      const record: AccountRecord = { ...input, id: crypto.randomUUID() };
      queryClient.setQueryData<AccountRecord[]>(key, (prev) => [...(prev ?? NO_ACCOUNTS), record]);
      // A narrowed filter gets the new account too, so it is visible right away.
      setPicked((prev) => (prev === null ? null : [...prev, record.id]));
      write(() => insertAccount(record), "Couldn't save the account", [key]);
      return {
        ...record,
        balance: record.startingBalance,
        liquidationFloor: record.liquidationLevel,
      };
    },
    [queryClient, write, key],
  );

  const updateAccount = useCallback(
    (id: string, input: NewAccount) => {
      const record: AccountRecord = { ...input, id };
      queryClient.setQueryData<AccountRecord[]>(key, (prev) =>
        (prev ?? NO_ACCOUNTS).map((a) => (a.id === id ? record : a)),
      );
      write(() => updateAccountRow(record), "Couldn't save the account", [key]);
    },
    [queryClient, write, key],
  );

  const removeAccount = useCallback(
    (id: string) => {
      queryClient.setQueryData<AccountRecord[]>(key, (prev) =>
        (prev ?? NO_ACCOUNTS).filter((a) => a.id !== id),
      );
      // The account's trades go with it, and so do their screenshot files.
      const tradeIds = new Set(
        (queryClient.getQueryData<Trade[]>(tradesKey(userId)) ?? [])
          .filter((t) => t.accountId === id)
          .map((t) => t.id),
      );
      const files = screenshotPaths(
        (queryClient.getQueryData<TradeScreenshot[]>(screenshotsKey(userId)) ?? []).filter((s) =>
          tradeIds.has(s.tradeId),
        ),
      );
      removeAccountTrades(id);
      queryClient.setQueryData<Payout[]>(payoutKey, (prev) =>
        (prev ?? NO_PAYOUTS).filter((p) => p.accountId !== id),
      );
      // Without it the filter keeps the other ticked accounts; with none left it shows all again.
      setPicked((prev) => {
        const rest = prev?.filter((x) => x !== id) ?? [];
        return rest.length === 0 ? null : rest;
      });
      // The database deletes the account's trades together with it; re-read both lists afterwards.
      write(
        async () => {
          await deleteAccount(id);
          await removeScreenshotsQuietly(files);
        },
        "Couldn't remove the account",
        [key, tradesKey(userId), screenshotsKey(userId), payoutKey],
      );
    },
    [queryClient, write, key, payoutKey, userId, removeAccountTrades],
  );

  const addPayout = useCallback(
    (input: NewPayout) => {
      const payout: Payout = { ...input, id: crypto.randomUUID() };
      queryClient.setQueryData<Payout[]>(payoutKey, (prev) =>
        [...(prev ?? NO_PAYOUTS), payout].sort(newestFirst),
      );
      // A reset gives the account a clean slate: the manual "violated" flag goes too.
      const cleared = (queryClient.getQueryData<AccountRecord[]>(key) ?? NO_ACCOUNTS).find(
        (a) => a.id === input.accountId && a.violated && input.mode === "reset",
      );
      if (cleared) {
        const record: AccountRecord = { ...cleared, violated: false };
        queryClient.setQueryData<AccountRecord[]>(key, (prev) =>
          (prev ?? NO_ACCOUNTS).map((a) => (a.id === record.id ? record : a)),
        );
      }
      write(
        async () => {
          await insertPayout(payout);
          if (cleared) await updateAccountRow({ ...cleared, violated: false });
        },
        "Couldn't save the payout",
        [payoutKey, key],
      );
      return payout;
    },
    [queryClient, write, key, payoutKey],
  );

  const removePayout = useCallback(
    (id: string) => {
      queryClient.setQueryData<Payout[]>(payoutKey, (prev) =>
        (prev ?? NO_PAYOUTS).filter((p) => p.id !== id),
      );
      write(() => deletePayout(id), "Couldn't delete the payout", [payoutKey]);
    },
    [queryClient, write, payoutKey],
  );

  // The ids the filter shows: every account, or the ticked ones that still exist (in list order).
  const selectedAccountIds = useMemo(() => {
    const ticked = picked === null ? null : new Set(picked);
    const shown = records.filter((r) => ticked === null || ticked.has(r.id)).map((r) => r.id);
    return shown.length > 0 ? shown : records.map((r) => r.id);
  }, [records, picked]);
  const allAccountsSelected = selectedAccountIds.length === records.length;

  const setSelectedAccountIds = useCallback(
    (ids: string[]) => {
      const wanted = new Set(ids);
      const chosen = records.filter((r) => wanted.has(r.id)).map((r) => r.id);
      // None, or every account, is the same as "all": new accounts then show up on their own.
      setPicked(chosen.length === 0 || chosen.length === records.length ? null : chosen);
    },
    [records],
  );

  const visibleAccounts = useMemo(() => {
    if (allAccountsSelected) return accounts;
    const shown = new Set(selectedAccountIds);
    return accounts.filter((a) => shown.has(a.id));
  }, [accounts, selectedAccountIds, allAccountsSelected]);

  const value = useMemo(
    () => ({
      accounts,
      selectedAccountIds,
      allAccountsSelected,
      setSelectedAccountIds,
      visibleAccounts,
      addAccount,
      updateAccount,
      removeAccount,
      payouts,
      addPayout,
      removePayout,
    }),
    [
      accounts,
      selectedAccountIds,
      allAccountsSelected,
      setSelectedAccountIds,
      visibleAccounts,
      addAccount,
      updateAccount,
      removeAccount,
      payouts,
      addPayout,
      removePayout,
    ],
  );

  return <AccountsContext.Provider value={value}>{children}</AccountsContext.Provider>;
}

export function useAccounts() {
  const ctx = useContext(AccountsContext);
  if (!ctx) throw new Error("useAccounts must be used inside <AccountsProvider>");
  return ctx;
}
