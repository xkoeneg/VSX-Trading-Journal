import { getSupabase } from "@/lib/supabase/client";

/** The private bucket of strategy pictures (see supabase/playbook-strategies.sql). */
const BUCKET = "playbook-images";
const SIGNED_SECONDS = 60 * 60;

/** Pictures larger than this are refused before they are sent. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const extensionOf = (file: File) => {
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (/^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  return file.type.split("/")[1]?.replace(/[^a-z0-9]/g, "") || "png";
};

/** Uploads a picture untouched into the user's own folder and returns its path. */
export async function uploadPlaybookImage(
  userId: string,
  strategyId: string,
  file: File,
): Promise<string> {
  const path = `${userId}/${strategyId}/${crypto.randomUUID()}.${extensionOf(file)}`;
  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "3600" });
  if (error) throw error;
  return path;
}

/** A temporary link to show a private picture. */
export async function signedPlaybookImageUrl(path: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .createSignedUrl(path, SIGNED_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

/** Deletes pictures; a failure is ignored on purpose (a stray file must never block the user). */
export async function removePlaybookImagesQuietly(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  try {
    await getSupabase().storage.from(BUCKET).remove(paths);
  } catch {
    // Nothing to do: the row is already gone or saved.
  }
}
