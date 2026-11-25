import { queryOptions } from "@tanstack/react-query";
import { fetchUserProfile } from "@/lib/supabase/profile-queries";

/** Query keys carry the user id, so one user's profile can never show up for another. */
export const profileKey = (userId: string) => ["user-profile", userId] as const;

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: profileKey(userId),
    queryFn: fetchUserProfile,
    staleTime: 60_000,
    retry: 1,
  });
