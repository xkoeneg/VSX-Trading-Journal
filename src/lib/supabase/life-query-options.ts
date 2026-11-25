import { queryOptions } from "@tanstack/react-query";
import { fetchLife } from "@/lib/supabase/life-queries";

/** Query keys carry the user id, so one user's challenge can never show up for another. */
export const lifeKey = (userId: string) => ["life-discipline", userId] as const;

export const lifeQuery = (userId: string) =>
  queryOptions({
    queryKey: lifeKey(userId),
    queryFn: fetchLife,
    staleTime: 60_000,
    retry: 1,
  });
