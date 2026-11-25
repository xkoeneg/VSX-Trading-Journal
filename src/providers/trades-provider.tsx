import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { screenshotsKey, tradesKey, tradesQuery } from "@/lib/supabase/query-options";
import { deleteTrades, insertTrades, updateTradeRow } from "@/lib/supabase/queries";
import { removeScreenshotsQuietly, screenshotPaths } from "@/lib/supabase/storage";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { NewTrade, Trade, TradeScreenshot } from "@/types/trading";

interface TradesContextValue {
  /** Every trade, newest first. Pages that follow the account filter use `useVisibleTrades()`. */
  trades: Trade[];
  /** Adds a trade and returns it. */
  addTrade: (input: NewTrade) => Trade;
  /** Adds several trades at once (CSV/MT import) and returns how many were added. */
  addTrades: (inputs: NewTrade[]) => number;
  /** Replaces the trade with this id (keeps the id, re-sorts in case the date changed). */
  updateTrade: (id: string, input: NewTrade) => void;
  /** Deletes the trades with these ids. */
  removeTrades: (ids: string[]) => void;
  /** Drops an account's trades from the screen (the database removes them with the account). */
  removeAccountTrades: (accountId: string) => void;
}

const TradesContext = createContext<TradesContextValue | null>(null);

const NO_TRADES: Trade[] = [];
const newestFirst = (a: Trade, b: Trade) => b.openedAt.localeCompare(a.openedAt);

/**
 * Single place that owns the trades list. Reads from Supabase (TanStack Query); every change shows
 * on screen first and is saved in the background (see `useWriter`). Consumers never see the database.
 * Mounted by AccountsProvider, which has already loaded the list, so `trades` is never half-empty.
 */
export function TradesProvider({ children }: { children: ReactNode }) {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: trades = NO_TRADES } = useQuery(tradesQuery(userId));
  const key = useMemo(() => tradesKey(userId), [userId]);

  const patch = useCallback(
    (change: (prev: Trade[]) => Trade[]) =>
      queryClient.setQueryData<Trade[]>(key, (prev) => change(prev ?? NO_TRADES)),
    [queryClient, key],
  );

  const addTrades = useCallback(
    (inputs: NewTrade[]) => {
      if (inputs.length === 0) return 0;
      const added = inputs.map((input): Trade => ({ ...input, id: crypto.randomUUID() }));
      patch((prev) => [...prev, ...added].sort(newestFirst));
      write(() => insertTrades(added), "Couldn't save the trades", [key]);
      return added.length;
    },
    [patch, write, key],
  );

  const addTrade = useCallback(
    (input: NewTrade) => {
      const trade: Trade = { ...input, id: crypto.randomUUID() };
      patch((prev) => [...prev, trade].sort(newestFirst));
      write(() => insertTrades([trade]), "Couldn't save the trade", [key]);
      return trade;
    },
    [patch, write, key],
  );

  const updateTrade = useCallback(
    (id: string, input: NewTrade) => {
      const trade: Trade = { ...input, id };
      patch((prev) => prev.map((t) => (t.id === id ? trade : t)).sort(newestFirst));
      write(() => updateTradeRow(trade), "Couldn't save the changes", [key]);
    },
    [patch, write, key],
  );

  const removeTrades = useCallback(
    (ids: string[]) => {
      const gone = new Set(ids);
      // The database drops the trades' screenshot rows with them; their files are deleted here.
      const files = screenshotPaths(
        (queryClient.getQueryData<TradeScreenshot[]>(screenshotsKey(userId)) ?? []).filter((s) =>
          gone.has(s.tradeId),
        ),
      );
      patch((prev) => prev.filter((t) => !gone.has(t.id)));
      write(
        async () => {
          await deleteTrades(ids);
          await removeScreenshotsQuietly(files);
        },
        "Couldn't delete the trades",
        [key, screenshotsKey(userId)],
      );
    },
    [queryClient, patch, write, key, userId],
  );

  const removeAccountTrades = useCallback(
    (accountId: string) => patch((prev) => prev.filter((t) => t.accountId !== accountId)),
    [patch],
  );

  const value = useMemo(
    () => ({ trades, addTrade, addTrades, updateTrade, removeTrades, removeAccountTrades }),
    [trades, addTrade, addTrades, updateTrade, removeTrades, removeAccountTrades],
  );

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>;
}

export function useTrades() {
  const ctx = useContext(TradesContext);
  if (!ctx) throw new Error("useTrades must be used inside <AccountsProvider>");
  return ctx;
}
