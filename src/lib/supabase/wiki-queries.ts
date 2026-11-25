import { getSupabase } from "@/lib/supabase/client";
import { wikiFromRow, wikiToRow, type WikiRow } from "@/lib/supabase/wiki-mappers";
import type { WikiEntry } from "@/types/wiki";

/** The user's concepts in the order they were added. */
export async function fetchWiki(): Promise<WikiEntry[]> {
  const { data, error } = await getSupabase()
    .from("wiki_entries")
    .select("*")
    .order("created_at", { ascending: true })
    .order("id");
  if (error) throw error;
  return (data as WikiRow[]).map(wikiFromRow);
}

/** Saves one or many concepts (new or edited); they are matched by id. */
export async function upsertWiki(entries: WikiEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const { error } = await getSupabase()
    .from("wiki_entries")
    .upsert(entries.map(wikiToRow), { onConflict: "id" });
  if (error) throw error;
}

export async function deleteWikiRow(id: string): Promise<void> {
  const { error } = await getSupabase().from("wiki_entries").delete().eq("id", id);
  if (error) throw error;
}
