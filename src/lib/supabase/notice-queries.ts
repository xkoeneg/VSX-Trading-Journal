import { getSupabase } from "@/lib/supabase/client";
import { noticeFromRow, noticeToRow, type NoticeRow } from "@/lib/supabase/notice-mappers";
import type { MarketNotice } from "@/types/notices";

/** The user's notices, newest first. */
export async function fetchNotices(): Promise<MarketNotice[]> {
  const { data, error } = await getSupabase()
    .from("market_notices")
    .select("*")
    .order("position", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id");
  if (error) throw error;
  return (data as NoticeRow[]).map(noticeFromRow);
}

/** Saves a new or edited notice; it is matched by its id. */
export async function upsertNotice(notice: MarketNotice): Promise<void> {
  const { error } = await getSupabase()
    .from("market_notices")
    .upsert(noticeToRow(notice), { onConflict: "id" });
  if (error) throw error;
}

export async function deleteNoticeRow(id: string): Promise<void> {
  const { error } = await getSupabase().from("market_notices").delete().eq("id", id);
  if (error) throw error;
}
