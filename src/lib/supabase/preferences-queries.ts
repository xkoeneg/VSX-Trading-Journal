import { getSupabase } from "@/lib/supabase/client";
import { cleanPreferences, type Preferences } from "@/lib/preferences";

/** The saved personal settings; a user who never saved any gets none. */
export async function fetchPreferences(): Promise<Preferences> {
  const { data, error } = await getSupabase()
    .from("user_profile")
    .select("preferences")
    .maybeSingle();
  if (error) throw error;
  return cleanPreferences((data as { preferences?: unknown } | null)?.preferences);
}

/** Saves all the personal settings at once (the profile row is created on the first save). */
export async function savePreferences(preferences: Preferences): Promise<void> {
  const { error } = await getSupabase()
    .from("user_profile")
    .upsert({ preferences }, { onConflict: "user_id" });
  if (error) throw error;
}
