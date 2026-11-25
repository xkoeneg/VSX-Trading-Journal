import { useQuery } from "@tanstack/react-query";
import { notebookCountQuery, notebookEntriesQuery } from "@/lib/supabase/notebook-query-options";
import { useUser } from "@/providers/auth-provider";

/**
 * How many notes the user has (not counting the trash), for the sidebar. It does not download the
 * notes: until the Notebook page has loaded them it asks the database for the number only; after
 * that it counts the notes the page already has, so adding or deleting a note changes it at once.
 */
export function useNotebookCount(): number | null {
  const userId = useUser().id;
  // `enabled: false` = read the cache only, never fetch the (large) notes from here.
  const loaded = useQuery({ ...notebookEntriesQuery(userId), enabled: false });
  const counted = useQuery(notebookCountQuery(userId));
  if (loaded.data) return loaded.data.filter((e) => e.deletedAt === null).length;
  return counted.data ?? null;
}
