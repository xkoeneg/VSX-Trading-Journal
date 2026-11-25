import { getSupabase } from "@/lib/supabase/client";
import { shareFromJson, viewerSnapshotFromJson } from "@/lib/supabase/share-mappers";
import type { ShareRole, ShareSettings, ViewerSnapshot } from "@/types/share";

/** The owner's codes and whether a master password is set. */
export async function fetchShareSettings(): Promise<ShareSettings> {
  const { data, error } = await getSupabase().rpc("share_get");
  if (error) throw error;
  return shareFromJson(data);
}

/** A brand new code for one role (the old one stops working). Returns the new code. */
export async function regenerateShareCode(role: ShareRole): Promise<string> {
  const { data, error } = await getSupabase().rpc("share_regenerate", { p_role: role });
  if (error) throw error;
  if (typeof data !== "string") throw new Error("No code came back");
  return data;
}

export async function revokeShareCode(role: ShareRole): Promise<void> {
  const { error } = await getSupabase().rpc("share_revoke", { p_role: role });
  if (error) throw error;
}

/**
 * Sets or changes the master password. The database keeps it hashed for the viewers' check, and
 * also keeps a copy only the owner can read back (`fetchMasterPassword`), so it can be viewed.
 */
export async function saveMasterPassword(password: string): Promise<void> {
  const { error } = await getSupabase().rpc("share_master_save", { p_password: password });
  if (error) throw error;
}

/**
 * The owner's saved master password, to show it. null = none saved yet (or it was set before
 * viewing existed: save it once more) or `viewer-share-master-view.sql` is not run yet.
 */
export async function fetchMasterPassword(): Promise<string | null> {
  const { data, error } = await getSupabase().rpc("share_master_get");
  if (error) return null;
  return typeof data === "string" && data !== "" ? data : null;
}

/**
 * The viewer's door: no account needed. null = the passcode or the master password is wrong (the
 * database never says which one).
 */
export async function fetchViewerSnapshot(
  code: string,
  password: string,
): Promise<ViewerSnapshot | null> {
  const { data, error } = await getSupabase().rpc("viewer_snapshot", {
    p_code: code,
    p_password: password,
  });
  if (error) throw error;
  return viewerSnapshotFromJson(data);
}

/** A short-lived link to the owner's profile photo (allowed for viewers while sharing is on). */
export async function viewerPhotoUrl(path: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .storage.from("profile-photos")
    .createSignedUrl(path, 60 * 60);
  return error ? null : data.signedUrl;
}

/**
 * A short-lived link to a trade's Execution/Result picture (allowed for viewers while sharing is on,
 * and only for those pictures).
 */
export async function viewerShotUrl(path: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .storage.from("trade-screenshots")
    .createSignedUrl(path, 60 * 60);
  return error ? null : data.signedUrl;
}
