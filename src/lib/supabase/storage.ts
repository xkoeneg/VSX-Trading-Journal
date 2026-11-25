import { getSupabase } from "@/lib/supabase/client";

const BUCKET = "trade-screenshots";
const REMOVE_CHUNK = 100;
/** Links to the private pictures work for an hour; the app asks for a fresh one when needed. */
const LINK_SECONDS = 3600;

/** Picture types every browser can show, and the file extension each one is saved with. */
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
export const SCREENSHOT_TYPES = Object.keys(EXTENSIONS);

/** Where a screenshot's small preview lives, next to the original ("<name>.thumb.jpg"). */
export const thumbPath = (path: string) => `${path.replace(/\.[^./]+$/, "")}.thumb.jpg`;

/**
 * Uploads a screenshot EXACTLY as the user picked it (no compression) and returns its path
 * ("<user id>/<random>.<ext>"). That path is what a `trade_screenshots` row stores. The small preview
 * is best effort: if it fails, the original is still saved and the app falls back to it.
 */
export async function uploadScreenshot(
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
export async function signedScreenshotUrl(path: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .createSignedUrl(path, LINK_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

/** Downloads a stored screenshot (the original) as a file, e.g. to copy it to another timeframe. */
export async function downloadScreenshot(path: string): Promise<File> {
  const response = await fetch(await signedScreenshotUrl(path));
  if (!response.ok) throw new Error("Couldn't download the screenshot");
  const blob = await response.blob();
  return new File([blob], path.split("/").pop() ?? "chart.png", { type: blob.type });
}

/**
 * Deletes screenshot files (and their previews). Never throws: a file that can't be removed is
 * only wasted space, and it must not turn a trade that WAS deleted into an error.
 */
export async function removeScreenshotsQuietly(paths: string[]): Promise<void> {
  const files = paths.flatMap((path) => [path, thumbPath(path)]);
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

/** The storage paths of these screenshots. */
export const screenshotPaths = (shots: { path: string }[]): string[] => shots.map((s) => s.path);
