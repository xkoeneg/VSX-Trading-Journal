import { getSupabase } from "@/lib/supabase/client";

const BUCKET = "profile-photos";
/** Links to the private photo work for an hour; the app asks for a fresh one when needed. */
const LINK_SECONDS = 3600;

/** Uploads a profile photo (already a small JPEG) and returns its path ("<user id>/<random>.jpg"). */
export async function uploadProfilePhoto(userId: string, photo: Blob): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(path, photo, { cacheControl: "31536000", upsert: false, contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

/** A temporary link the browser can show in an <img>. */
export async function signedProfilePhotoUrl(path: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .createSignedUrl(path, LINK_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

/** Deletes an old photo. Never throws: a leftover file is only wasted space. */
export async function removeProfilePhotoQuietly(path: string): Promise<void> {
  try {
    await getSupabase().storage.from(BUCKET).remove([path]);
  } catch {
    // harmless
  }
}
