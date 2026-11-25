import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { DEFAULT_SETTINGS } from "@/lib/supabase/playbook-mappers";
import {
  playbookItemsKey,
  playbookPillarsKey,
  playbookSettingsKey,
  playbookStrategiesKey,
} from "@/lib/supabase/playbook-query-options";
import { playbookDb } from "@/test/fake-playbook-db";
import type {
  PlaybookItem,
  PlaybookPillar,
  PlaybookSettings,
  PlaybookStrategy,
} from "@/types/playbook";

/** The user id the tests pretend to be signed in as (they mock `useUser` to return it). */
export const PLAYBOOK_TEST_USER = "test-user";

export const pillar = (id: string, over: Partial<PlaybookPillar> = {}): PlaybookPillar => ({
  id,
  name: id,
  color: "green",
  icon: "Layers",
  position: 0,
  ...over,
});

export const strategy = (id: string, over: Partial<PlaybookStrategy> = {}): PlaybookStrategy => ({
  id,
  title: id,
  summary: null,
  images: [],
  exampleNotes: null,
  steps: [],
  position: 0,
  ...over,
});

export const rule = (
  id: string,
  pillarId: string,
  over: Partial<PlaybookItem> = {},
): PlaybookItem => ({
  id,
  pillarId,
  type: "rule",
  title: id,
  description: null,
  category: null,
  severity: "warning",
  iconKind: "icon",
  iconValue: null,
  color: "none",
  bullet: "bullet",
  textSize: "normal",
  position: 0,
  ...over,
});

/** Fills the fake database and returns a QueryClient already holding it, as if loaded from Supabase. */
export function seededPlaybookClient(
  seed: {
    pillars?: PlaybookPillar[];
    items?: PlaybookItem[];
    strategies?: PlaybookStrategy[];
    settings?: Partial<PlaybookSettings>;
  } = {},
) {
  playbookDb.pillars = [...(seed.pillars ?? [])];
  playbookDb.items = [...(seed.items ?? [])];
  playbookDb.strategies = [...(seed.strategies ?? [])];
  playbookDb.settings = { ...DEFAULT_SETTINGS, ...seed.settings };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(playbookPillarsKey(PLAYBOOK_TEST_USER), playbookDb.pillars);
  client.setQueryData(playbookItemsKey(PLAYBOOK_TEST_USER), playbookDb.items);
  client.setQueryData(playbookStrategiesKey(PLAYBOOK_TEST_USER), playbookDb.strategies);
  client.setQueryData(playbookSettingsKey(PLAYBOOK_TEST_USER), playbookDb.settings);
  return client;
}

/** `wrapper` for `renderHook` / `render`: just Query. */
export function playbookWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}
