import { getSupabase } from "@/lib/supabase/client";
import { thumbPath } from "@/lib/supabase/storage";

const BUCKET = "notice-images";

/** Pictures larger than this are refused before they are sent (same limit as the playbook). */
export const MAX_NOTICE_IMAGE_BYTES = 10 * 1024 * 1024;
const REMOVE_CHUNK = 100;
const LINK_SECONDS = 3600;

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/**
 * Uploads a notice picture exactly as picked and returns its path ("<user id>/<random>.<ext>").
 * The small preview for the cards is best effort: without it the card shows the original.
 * Same rules as `storage.ts`, but its own private bucket, so notices never mix with trades.
 */
export async function uploadNoticeImage(
  userId: string,
  file: Blob,
  thumb: Blob | null,
): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[file.type] ?? "png"}`;
  const bucket = getSupabase().storage.from(BUCKET);
  const upload = { cacheControl: "31536000", upsert: false };
  const { error } = await bucket.upload(path, file, { ...upload, contentType: file.type });
  if (error) throw error;
  if (thumb) await bucket.upload(thumbPath(path), thumb, { ...upload, contentType: "image/jpeg" });
  return path;
}

/** A temporary link the browser can show in an <img>. */
export async function signedNoticeUrl(path: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .createSignedUrl(path, LINK_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

/** Deletes pictures (and their previews). Never throws: a leftover file is only wasted space. */
export async function removeNoticeImagesQuietly(paths: string[]): Promise<void> {
  const files = paths.flatMap((p) => [p, thumbPath(p)]);
  try {
    for (let i = 0; i < files.length; i += REMOVE_CHUNK) {
      await getSupabase()
        .storage.from(BUCKET)
        .remove(files.slice(i, i + REMOVE_CHUNK));
    }
  } catch {
    // leftover files are harmless
  }
}
