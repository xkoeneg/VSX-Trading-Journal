import { queryOptions } from "@tanstack/react-query";
import { fetchNotices } from "@/lib/supabase/notice-queries";

/** Query keys carry the user id, so one user's notices can never show up for another. */
export const noticesKey = (userId: string) => ["market-notices", userId] as const;

export const noticesQuery = (userId: string) =>
  queryOptions({
    queryKey: noticesKey(userId),
    queryFn: fetchNotices,
    staleTime: 60_000,
    retry: 1,
  });
