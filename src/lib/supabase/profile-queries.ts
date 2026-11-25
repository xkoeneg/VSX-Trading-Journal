import { getSupabase } from "@/lib/supabase/client";
import { profileFromRow, profileToRow, type ProfileRow } from "@/lib/supabase/profile-mappers";
import type { UserProfile } from "@/types/profile";

/** The user's profile; a user who never saved one gets the defaults. */
export async function fetchUserProfile(): Promise<UserProfile> {
  const { data, error } = await getSupabase().from("user_profile").select("*").maybeSingle();
  if (error) throw error;
  return profileFromRow(data as ProfileRow | null);
}

/** Saves only the fields that changed (the row is created on the first save). */
export async function saveUserProfile(change: Partial<UserProfile>): Promise<void> {
  const { error } = await getSupabase()
    .from("user_profile")
    .upsert(profileToRow(change), { onConflict: "user_id" });
  if (error) throw error;
}
