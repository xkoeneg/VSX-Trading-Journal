import { queryOptions } from "@tanstack/react-query";
import { fetchMasterPassword, fetchShareSettings } from "@/lib/supabase/share-queries";

/** Query keys carry the user id, so one user's codes can never show up for another. */
export const shareKey = (userId: string) => ["share-settings", userId] as const;

export const shareQuery = (userId: string) =>
  queryOptions({
    queryKey: shareKey(userId),
    queryFn: fetchShareSettings,
    staleTime: 60_000,
    retry: 1,
  });

export const masterKey = (userId: string) => ["share-master", userId] as const;

/** The saved master password (null when there is none to show). Never fails: a miss is just null. */
export const masterQuery = (userId: string) =>
  queryOptions({
    queryKey: masterKey(userId),
    queryFn: fetchMasterPassword,
    staleTime: 60_000,
    retry: 0,
  });
