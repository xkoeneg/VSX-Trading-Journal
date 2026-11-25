import { queryOptions } from "@tanstack/react-query";
import {
  fetchNotebookCount,
  fetchNotebookEntries,
  fetchNotebookFolders,
} from "@/lib/supabase/notebook-queries";

/** Query keys carry the user id, so one user's notes can never show up for another. */
export const notebookEntriesKey = (userId: string) => ["notebook-entries", userId] as const;
export const notebookCountKey = (userId: string) => ["notebook-count", userId] as const;
export const notebookFoldersKey = (userId: string) => ["notebook-folders", userId] as const;

export const notebookEntriesQuery = (userId: string) =>
  queryOptions({
    queryKey: notebookEntriesKey(userId),
    queryFn: fetchNotebookEntries,
    staleTime: 60_000,
    retry: 1,
  });

export const notebookFoldersQuery = (userId: string) =>
  queryOptions({
    queryKey: notebookFoldersKey(userId),
    queryFn: fetchNotebookFolders,
    staleTime: 60_000,
    retry: 1,
  });

export const notebookCountQuery = (userId: string) =>
  queryOptions({
    queryKey: notebookCountKey(userId),
    queryFn: fetchNotebookCount,
    staleTime: 60_000,
    retry: 1,
  });
