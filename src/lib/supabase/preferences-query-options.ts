import { queryOptions } from "@tanstack/react-query";
import { fetchPreferences } from "@/lib/supabase/preferences-queries";

export const preferencesKey = (userId: string) => ["preferences", userId] as const;

export const preferencesQuery = (userId: string) =>
  queryOptions({
    queryKey: preferencesKey(userId),
    queryFn: fetchPreferences,
    staleTime: Infinity,
    retry: 1,
  });
