import { queryOptions } from "@tanstack/react-query";
import {
  fetchPlaybookItems,
  fetchPlaybookPillars,
  fetchPlaybookSettings,
  fetchPlaybookStrategies,
} from "@/lib/supabase/playbook-queries";

/** Same rule as the other lists: fresh for a minute; a write re-reads when the database is up to date. */
const STALE_MS = 60_000;

/** Query keys carry the user id, so one user's playbook can never show up for another. */
export const playbookPillarsKey = (userId: string) => ["playbook-pillars", userId] as const;
export const playbookItemsKey = (userId: string) => ["playbook-items", userId] as const;
export const playbookStrategiesKey = (userId: string) => ["playbook-strategies", userId] as const;
export const playbookSettingsKey = (userId: string) => ["playbook-settings", userId] as const;

export const playbookPillarsQuery = (userId: string) =>
  queryOptions({
    queryKey: playbookPillarsKey(userId),
    queryFn: fetchPlaybookPillars,
    staleTime: STALE_MS,
    retry: 1,
  });

export const playbookItemsQuery = (userId: string) =>
  queryOptions({
    queryKey: playbookItemsKey(userId),
    queryFn: fetchPlaybookItems,
    staleTime: STALE_MS,
    retry: 1,
  });

export const playbookSettingsQuery = (userId: string) =>
  queryOptions({
    queryKey: playbookSettingsKey(userId),
    queryFn: fetchPlaybookSettings,
    staleTime: STALE_MS,
    retry: 1,
  });

export const playbookStrategiesQuery = (userId: string) =>
  queryOptions({
    queryKey: playbookStrategiesKey(userId),
    queryFn: fetchPlaybookStrategies,
    staleTime: STALE_MS,
    retry: 1,
  });
