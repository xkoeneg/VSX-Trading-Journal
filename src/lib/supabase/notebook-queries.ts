import { getSupabase } from "@/lib/supabase/client";
import {
  entryFromRow,
  entryToRow,
  folderFromRow,
  folderToRow,
  type NotebookEntryRow,
  type NotebookFolderRow,
} from "@/lib/supabase/notebook-mappers";
import type { NotebookEntry, NotebookFolder } from "@/types/notebook";

export async function fetchNotebookEntries(): Promise<NotebookEntry[]> {
  const { data, error } = await getSupabase()
    .from("notebook_entries")
    .select("*")
    .order("updated_at", { ascending: false })
    .order("id");
  if (error) throw error;
  return (data as NotebookEntryRow[]).map(entryFromRow);
}

/** How many notes are not in the trash. Only a number comes back (no note bodies), for the sidebar. */
export async function fetchNotebookCount(): Promise<number> {
  const { count, error } = await getSupabase()
    .from("notebook_entries")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function fetchNotebookFolders(): Promise<NotebookFolder[]> {
  const { data, error } = await getSupabase()
    .from("notebook_folders")
    .select("id, name, color, position, deleted_at")
    .order("position")
    .order("name");
  if (error) throw error;
  return (data as NotebookFolderRow[]).map(folderFromRow);
}

/** Saves one or many notes (new or edited); they are matched by id. */
export async function upsertNotebookEntries(entries: NotebookEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const { error } = await getSupabase()
    .from("notebook_entries")
    .upsert(entries.map(entryToRow), { onConflict: "id" });
  if (error) throw error;
}

export async function deleteNotebookEntryRows(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await getSupabase().from("notebook_entries").delete().in("id", ids);
  if (error) throw error;
}

/** Saves one or many folders; matched by id. */
export async function upsertNotebookFolders(folders: NotebookFolder[]): Promise<void> {
  if (folders.length === 0) return;
  const { error } = await getSupabase()
    .from("notebook_folders")
    .upsert(folders.map(folderToRow), { onConflict: "id" });
  if (error) throw error;
}

export async function deleteNotebookFolderRows(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await getSupabase().from("notebook_folders").delete().in("id", ids);
  if (error) throw error;
}
