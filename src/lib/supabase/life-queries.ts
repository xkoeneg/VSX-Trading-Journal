import { getSupabase } from "@/lib/supabase/client";
import { lifeFromRow, lifeToRow, type LifeRow } from "@/lib/supabase/life-mappers";
import type { LifeState } from "@/types/life";

/** The user's challenge; a user who never started one gets the empty state. */
export async function fetchLife(): Promise<LifeState> {
  const { data, error } = await getSupabase().from("life_discipline").select("*").maybeSingle();
  if (error) throw error;
  return lifeFromRow(data as LifeRow | null);
}

/** Saves only the fields that changed (the row is created on the first save). */
export async function saveLife(change: Partial<LifeState>): Promise<void> {
  const { error } = await getSupabase()
    .from("life_discipline")
    .upsert(lifeToRow(change), { onConflict: "user_id" });
  if (error) throw error;
}
