import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { buildBackup, type BackupData, type BackupFile, type PictureRef } from "@/lib/backup";

/** A picture read from storage (or from a .zip), with its small preview when there is one. */
export interface PictureFile {
  kind: PictureRef["kind"];
  path: string;
  bytes: Uint8Array;
  thumb: Uint8Array | null;
}

const MANIFEST = "backup.json";
const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

const extensionOf = (path: string) => /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? "png";

/** The picture's type, from the extension its path was saved with. */
export const imageTypeOf = (path: string): string => IMAGE_TYPES[extensionOf(path)] ?? "image/png";

/**
 * One .zip with `backup.json` (the data and the picture list) and the picture files under
 * `pictures/`. Pictures are already compressed, so they are stored as they are.
 */
export function packBackupZip(
  data: BackupData,
  pictures: PictureFile[],
  now: Date = new Date(),
): Uint8Array {
  const refs: PictureRef[] = [];
  const files: Zippable = {};
  pictures.forEach((picture, i) => {
    const file = `pictures/${i}.${extensionOf(picture.path)}`;
    files[file] = [picture.bytes, { level: 0 }];
    if (picture.thumb) {
      files[`pictures/${i}.thumb.jpg`] = [picture.thumb, { level: 0 }];
      refs.push({ kind: picture.kind, path: picture.path, file, thumb: `pictures/${i}.thumb.jpg` });
    } else {
      refs.push({ kind: picture.kind, path: picture.path, file });
    }
  });
  files[MANIFEST] = strToU8(JSON.stringify(buildBackup(data, now, refs), null, 2));
  return zipSync(files);
}

export type UnpackedBackup =
  { ok: true; text: string; pictures: PictureFile[] } | { ok: false; error: string };

/** Opens a backup .zip: the data as text (for `parseBackup`) and the pictures it carries. */
export function unpackBackupZip(bytes: Uint8Array): UnpackedBackup {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    return { ok: false, error: "That file isn't a valid backup (it isn't a .zip)." };
  }
  const manifest = entries[MANIFEST];
  if (!manifest) return { ok: false, error: "That .zip has no backup.json inside." };
  const text = strFromU8(manifest);

  let refs: unknown;
  try {
    refs = (JSON.parse(text) as Partial<BackupFile>).pictures;
  } catch {
    return { ok: false, error: "That file isn't a valid backup (backup.json is damaged)." };
  }
  const pictures: PictureFile[] = [];
  for (const ref of Array.isArray(refs) ? (refs as PictureRef[]) : []) {
    const bytesOf = entries[ref.file];
    if (!bytesOf || (ref.kind !== "trade" && ref.kind !== "profile" && ref.kind !== "notice")) {
      continue;
    }
    pictures.push({
      kind: ref.kind,
      path: ref.path,
      bytes: bytesOf,
      thumb: (ref.thumb ? entries[ref.thumb] : undefined) ?? null,
    });
  }
  return { ok: true, text, pictures };
}

/** Reads a chosen backup file, a .zip (with pictures) or a plain .json (without). */
export async function readBackupFile(file: File): Promise<UnpackedBackup> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  // A .zip starts with "PK"; anything else is read as the JSON text.
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return unpackBackupZip(bytes);
  return { ok: true, text: strFromU8(bytes), pictures: [] };
}
