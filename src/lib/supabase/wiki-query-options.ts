import { queryOptions } from "@tanstack/react-query";
import { fetchWiki } from "@/lib/supabase/wiki-queries";

/** Query keys carry the user id, so one user's wiki can never show up for another. */
export const wikiKey = (userId: string) => ["wiki-entries", userId] as const;

export const wikiQuery = (userId: string) =>
  queryOptions({
    queryKey: wikiKey(userId),
    queryFn: fetchWiki,
    staleTime: 60_000,
    retry: 1,
  });
