import { queryOptions } from "@tanstack/react-query";
import {
  fetchAccounts,
  fetchJournalOptions,
  fetchPayouts,
  fetchTradeScreenshots,
  fetchTrades,
} from "@/lib/supabase/queries";

/** Data stays fresh for a minute; a write re-reads it as soon as the database is up to date. */
const STALE_MS = 60_000;

/** Query keys carry the user id, so one user's data can never show up for another. */
export const accountsKey = (userId: string) => ["accounts", userId] as const;
export const tradesKey = (userId: string) => ["trades", userId] as const;
export const payoutsKey = (userId: string) => ["payouts", userId] as const;
export const screenshotsKey = (userId: string) => ["trade-screenshots", userId] as const;
export const journalOptionsKey = (userId: string) => ["journal-options", userId] as const;

export const accountsQuery = (userId: string) =>
  queryOptions({
    queryKey: accountsKey(userId),
    queryFn: fetchAccounts,
    staleTime: STALE_MS,
    retry: 1,
  });

export const tradesQuery = (userId: string) =>
  queryOptions({
    queryKey: tradesKey(userId),
    queryFn: fetchTrades,
    staleTime: STALE_MS,
    retry: 1,
  });

export const payoutsQuery = (userId: string) =>
  queryOptions({
    queryKey: payoutsKey(userId),
    queryFn: fetchPayouts,
    staleTime: STALE_MS,
    retry: 1,
  });

export const journalOptionsQuery = (userId: string) =>
  queryOptions({
    queryKey: journalOptionsKey(userId),
    queryFn: fetchJournalOptions,
    staleTime: STALE_MS,
    retry: 1,
  });

export const screenshotsQuery = (userId: string) =>
  queryOptions({
    queryKey: screenshotsKey(userId),
    queryFn: fetchTradeScreenshots,
    staleTime: STALE_MS,
    retry: 1,
  });
