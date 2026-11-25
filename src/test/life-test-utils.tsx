import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { DEFAULT_LIFE_STATE } from "@/lib/life";
import { lifeKey } from "@/lib/supabase/life-query-options";
import { lifeDb } from "@/test/fake-life-db";
import type { ChallengeConfig, LifeState } from "@/types/life";

export const LIFE_TEST_USER = "test-user";

/** A small running challenge: two daily items and one Monday-only item. */
export const testConfig = (since: string): ChallengeConfig => ({
  title: "Monk Mode",
  motto: "Stay the course.",
  durationDays: 10,
  recheckTokens: 1,
  categories: [
    {
      id: "c1",
      label: "Body",
      color: "green",
      iconKind: "icon",
      iconValue: "Dumbbell",
      items: [
        { id: "gym", text: "Workout", since },
        { id: "water", text: "Drink water", since },
      ],
    },
  ],
  weeklyEnabled: false,
  weekly: [],
});

/** A QueryClient already holding the challenge, as if loaded from Supabase (and the fake db too). */
export function seededLifeClient(seed: Partial<LifeState> = {}) {
  const state: LifeState = { ...DEFAULT_LIFE_STATE, ...seed };
  lifeDb.state = state;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(lifeKey(LIFE_TEST_USER), state);
  return client;
}

export const lifeWrapper = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
