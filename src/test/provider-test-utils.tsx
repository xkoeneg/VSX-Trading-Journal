import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  accountsKey,
  journalOptionsKey,
  payoutsKey,
  screenshotsKey,
  tradesKey,
} from "@/lib/supabase/query-options";
import { fakeDb } from "@/test/fake-db";
import type { AccountRecord, Payout } from "@/types/account";
import type { JournalOption, Trade, TradeScreenshot } from "@/types/trading";

/** The user id the tests pretend to be signed in as (they mock `useUser` to return it). */
export const TEST_USER_ID = "test-user";

/**
 * Fills the fake database and returns a QueryClient already holding the user's accounts, trades and payouts, as if they had been loaded from
 * Supabase: the providers then render at once, without any network.
 */
export function seededQueryClient(
  seed: {
    accounts?: AccountRecord[];
    trades?: Trade[];
    payouts?: Payout[];
    journalOptions?: JournalOption[];
    screenshots?: TradeScreenshot[];
  } = {},
) {
  fakeDb.accounts = [...(seed.accounts ?? [])];
  fakeDb.trades = [...(seed.trades ?? [])];
  fakeDb.payouts = [...(seed.payouts ?? [])];
  fakeDb.journalOptions = [...(seed.journalOptions ?? [])];
  fakeDb.screenshots = [...(seed.screenshots ?? [])];
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(accountsKey(TEST_USER_ID), seed.accounts ?? []);
  client.setQueryData(tradesKey(TEST_USER_ID), seed.trades ?? []);
  client.setQueryData(payoutsKey(TEST_USER_ID), seed.payouts ?? []);
  client.setQueryData(journalOptionsKey(TEST_USER_ID), seed.journalOptions ?? []);
  client.setQueryData(screenshotsKey(TEST_USER_ID), seed.screenshots ?? []);
  return client;
}

/** `wrapper` for `renderHook`: Query + the provider(s) under test. */
export function queryWrapper(
  client: QueryClient,
  provider: (props: { children: ReactNode }) => ReactNode,
) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{provider({ children })}</QueryClientProvider>;
  };
}
