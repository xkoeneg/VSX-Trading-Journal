import { getSupabase } from "@/lib/supabase/client";
import type { BackupData } from "@/lib/backup";
import { imageTypeOf, type PictureFile } from "@/lib/backup-zip";
import { cleanPreferences } from "@/lib/preferences";
import { fetchLife, saveLife } from "@/lib/supabase/life-queries";
import { fetchNotices, upsertNotice } from "@/lib/supabase/notice-queries";
import {
  fetchNotebookEntries,
  fetchNotebookFolders,
  upsertNotebookEntries,
  upsertNotebookFolders,
} from "@/lib/supabase/notebook-queries";
import {
  fetchPlaybookItems,
  fetchPlaybookPillars,
  fetchPlaybookSettings,
  fetchPlaybookStrategies,
  insertPlaybookItems,
  insertPlaybookPillars,
  savePlaybookSettings,
  upsertPlaybookStrategies,
} from "@/lib/supabase/playbook-queries";
import {
  fetchAccounts,
  fetchJournalOptions,
  fetchPayouts,
  fetchTradeScreenshots,
  fetchTrades,
  insertAccount,
  insertPayout,
  insertTradeScreenshots,
  insertTrades,
  updateJournalOptions,
} from "@/lib/supabase/queries";
import { fetchPreferences, savePreferences } from "@/lib/supabase/preferences-queries";
import { fetchUserProfile, saveUserProfile } from "@/lib/supabase/profile-queries";
import { signedProfilePhotoUrl, uploadProfilePhoto } from "@/lib/supabase/profile-storage";
import {
  removeNoticeImagesQuietly,
  signedNoticeUrl,
  uploadNoticeImage,
} from "@/lib/supabase/notice-storage";
import {
  removeScreenshotsQuietly,
  screenshotPaths,
  signedScreenshotUrl,
  thumbPath,
  uploadScreenshot,
} from "@/lib/supabase/storage";
import { fetchWiki, upsertWiki } from "@/lib/supabase/wiki-queries";
import type { UserProfile } from "@/types/profile";
import type { Trade, TradeScreenshot } from "@/types/trading";

/** Reads everything the journal keeps in the database (straight from it, not from the screen). */
export async function collectBackupData(): Promise<BackupData> {
  const [
    accounts,
    payouts,
    trades,
    screenshots,
    journalOptions,
    playbookPillars,
    playbookItems,
    playbookStrategies,
    playbookSettings,
    life,
    notices,
    wiki,
    notebookEntries,
    notebookFolders,
    profile,
    preferences,
  ] = await Promise.all([
    fetchAccounts(),
    fetchPayouts(),
    fetchTrades(),
    fetchTradeScreenshots(),
    fetchJournalOptions(),
    fetchPlaybookPillars(),
    fetchPlaybookItems(),
    fetchPlaybookStrategies(),
    fetchPlaybookSettings(),
    fetchLife(),
    fetchNotices(),
    fetchWiki(),
    fetchNotebookEntries(),
    fetchNotebookFolders(),
    fetchUserProfile(),
    // The column comes from `supabase/preferences.sql`; a journal without it still backs up.
    fetchPreferences().catch(() => cleanPreferences(null)),
  ]);
  return {
    accounts,
    payouts,
    trades,
    screenshots,
    journalOptions,
    playbookPillars,
    playbookItems,
    playbookStrategies,
    playbookSettings,
    life,
    notices,
    wiki,
    notebookEntries,
    notebookFolders,
    profile,
    preferences,
  };
}

/** Runs `task` over `items`, a few at a time. */
async function mapLimit<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      if (item !== undefined) await task(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

/** True when Supabase Storage says the object doesn't exist (not a network or auth failure). */
function isNotFound(error: unknown): boolean {
  const e = error as { message?: unknown; statusCode?: unknown; status?: unknown } | null;
  const code = String(e?.statusCode ?? e?.status ?? "");
  const message = typeof e?.message === "string" ? e.message : "";
  return code === "404" || /not found|does not exist/i.test(message);
}

/** `gone` = the file is not in storage any more (nothing to lose); otherwise it just failed. */
interface Fetched {
  bytes: Uint8Array | null;
  gone: boolean;
}

async function fetchBytes(url: string): Promise<Fetched> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return { bytes: new Uint8Array(await response.arrayBuffer()), gone: false };
      if (response.status === 404) return { bytes: null, gone: true };
    } catch {
      /* network hiccup: try once more */
    }
  }
  return { bytes: null, gone: false };
}

const bytesOf = async (getUrl: () => Promise<string>): Promise<Fetched> => {
  let url: string;
  try {
    url = await getUrl();
  } catch (error) {
    // Only "object not found" means the file is really gone. A network or session error must NOT
    // count as gone, or a picture that still exists could be erased without being backed up.
    return { bytes: null, gone: isNotFound(error) };
  }
  return fetchBytes(url);
};

export interface ReadPictures {
  pictures: PictureFile[];
  /** Pictures that are in the data, still in storage, but couldn't be downloaded. */
  missing: number;
  /** Pictures whose row exists but whose file is already gone from storage (nothing to back up). */
  gone: number;
}

/** Every picture path used by the notices and the wiki (each once). */
function noticePicturePaths(data: BackupData): string[] {
  const paths = [
    ...data.notices.flatMap((n) => [...n.images, ...n.parts.flatMap((part) => part.images)]),
    ...data.wiki.flatMap((entry) => entry.images),
  ];
  return [...new Set(paths)];
}

/** Downloads the trade, notice and wiki screenshots (with their previews) and the profile photo. */
export async function readPictures(
  data: BackupData,
  onProgress: (done: number, total: number) => void,
): Promise<ReadPictures> {
  type Job = { kind: PictureFile["kind"]; path: string };
  const jobs: Job[] = [...new Set(data.screenshots.map((s) => s.path))].map((path) => ({
    kind: "trade",
    path,
  }));
  if (data.profile?.avatarKind === "photo" && data.profile.avatarPath) {
    jobs.push({ kind: "profile", path: data.profile.avatarPath });
  }
  // Market Notices and the Wiki keep their pictures in the same private bucket.
  for (const path of noticePicturePaths(data)) jobs.push({ kind: "notice", path });

  const pictures: PictureFile[] = [];
  let done = 0;
  let gone = 0;
  onProgress(0, jobs.length);
  await mapLimit(jobs, 5, async (job) => {
    const signer = (path: string) =>
      job.kind === "trade"
        ? signedScreenshotUrl(path)
        : job.kind === "notice"
          ? signedNoticeUrl(path)
          : signedProfilePhotoUrl(path);
    const { bytes, gone: isGone } = await bytesOf(() => signer(job.path));
    if (bytes) {
      const thumb =
        job.kind === "profile" ? null : (await bytesOf(() => signer(thumbPath(job.path)))).bytes;
      pictures.push({ kind: job.kind, path: job.path, bytes, thumb });
    } else if (isGone) {
      gone += 1;
    }
    done += 1;
    onProgress(done, jobs.length);
  });
  return { pictures, missing: jobs.length - pictures.length - gone, gone };
}

/** Empties one of the user's tables (the database only lets a user touch their own rows). */
async function wipe(table: string): Promise<void> {
  const { error } = await getSupabase().from(table).delete().not("id", "is", null);
  if (error) throw error;
}

/** Empties a one-row-per-user table (its key is `user_id`, it has no `id`). */
async function wipeOwnRow(table: string): Promise<void> {
  const { error } = await getSupabase().from(table).delete().not("user_id", "is", null);
  if (error) throw error;
}

/**
 * Replaces everything in the journal with the backup. The pictures go up first (a failure there
 * changes nothing); then what is there is removed and the backup is put in, parents before
 * children. The old picture files are left in storage (the safety copy still points at them).
 * Run it inside `enqueueWrite`.
 */
export async function restoreBackupData(
  data: BackupData,
  pictures: PictureFile[],
  userId: string,
): Promise<void> {
  // 1) Pictures: each one gets a new path in this user's folder, and the data is pointed at it.
  const moved = new Map<string, string>();
  await mapLimit(
    pictures.filter((p) => p.kind === "trade"),
    4,
    async (p) => {
      const type = imageTypeOf(p.path);
      const thumb = p.thumb ? new Blob([new Uint8Array(p.thumb)], { type: "image/jpeg" }) : null;
      const path = await uploadScreenshot(
        userId,
        new Blob([new Uint8Array(p.bytes)], { type }),
        thumb,
      );
      moved.set(p.path, path);
    },
  );
  const noticeMoved = new Map<string, string>();
  await mapLimit(
    pictures.filter((p) => p.kind === "notice"),
    4,
    async (p) => {
      const type = imageTypeOf(p.path);
      const thumb = p.thumb ? new Blob([new Uint8Array(p.thumb)], { type: "image/jpeg" }) : null;
      const path = await uploadNoticeImage(
        userId,
        new Blob([new Uint8Array(p.bytes)], { type }),
        thumb,
      );
      noticeMoved.set(p.path, path);
    },
  );
  const repoint = (paths: string[]) => paths.map((path) => noticeMoved.get(path) ?? path);
  const notices = data.notices.map((n) => ({
    ...n,
    images: repoint(n.images),
    parts: n.parts.map((part) => ({ ...part, images: repoint(part.images) })),
  }));
  const wiki = data.wiki.map((entry) => ({ ...entry, images: repoint(entry.images) }));
  const photo = pictures.find((p) => p.kind === "profile");
  const photoPath = photo
    ? await uploadProfilePhoto(
        userId,
        new Blob([new Uint8Array(photo.bytes)], { type: "image/jpeg" }),
      )
    : null;
  const screenshots = data.screenshots.map((s) => ({ ...s, path: moved.get(s.path) ?? s.path }));

  // 2) Remove what is there. Removing an account also removes its trades, payouts and trade
  //    pictures' rows; removing a pillar removes its rules and dividers.
  await wipe("accounts");
  await wipe("journal_options");
  await wipe("playbook_pillars");
  await wipe("playbook_strategies");
  await wipe("market_notices");
  await wipe("wiki_entries");
  await wipe("notebook_entries");
  await wipe("notebook_folders");

  // 3) Put the backup in.
  for (const account of data.accounts) await insertAccount(account);
  for (const payout of data.payouts) await insertPayout(payout);
  await insertTrades(data.trades);
  if (screenshots.length > 0) await insertTradeScreenshots(screenshots);
  await updateJournalOptions(data.journalOptions);

  if (data.playbookPillars.length > 0) await insertPlaybookPillars(data.playbookPillars);
  if (data.playbookItems.length > 0) await insertPlaybookItems(data.playbookItems);
  await upsertPlaybookStrategies(data.playbookStrategies);
  await savePlaybookSettings(data.playbookSettings);

  await saveLife(data.life);
  for (const notice of notices) await upsertNotice(notice);
  await upsertWiki(wiki);
  await upsertNotebookFolders(data.notebookFolders);
  await upsertNotebookEntries(data.notebookEntries);

  // 4) Profile and personal settings (only when the file has them).
  if (data.profile) await saveUserProfile(profileChange(data.profile, photoPath));
  if (data.preferences) await savePreferences(data.preferences).catch(() => undefined);
}

/**
 * What of the saved profile to write back. A photo only comes back when its file is in the backup;
 * a backup that had a photo but no file keeps the avatar the journal has now.
 */
function profileChange(saved: UserProfile, photoPath: string | null): Partial<UserProfile> {
  const change: Partial<UserProfile> = {
    displayName: saved.displayName,
    avatarPreset: saved.avatarPreset,
    hideEmail: saved.hideEmail,
  };
  if (saved.avatarKind === "preset") {
    change.avatarKind = "preset";
    change.avatarPath = null;
  } else if (photoPath !== null) {
    change.avatarKind = "photo";
    change.avatarPath = photoPath;
  }
  return change;
}

/** Adds trades (and their picture records) that an import has already checked. */
export async function insertImportedTrades(
  trades: Trade[],
  screenshots: TradeScreenshot[],
): Promise<void> {
  await insertTrades(trades);
  if (screenshots.length > 0) await insertTradeScreenshots(screenshots);
}

/**
 * Empties the whole journal: accounts (and with them trades, payouts and trade picture records),
 * the pick-lists, the playbook, Life Discipline, notices, wiki and notebook. The profile (name,
 * photo) and the personal settings stay: they are the person, not the journal. The picture files
 * are removed last and only once the data is gone, so a failure part-way never leaves records
 * pointing at deleted files. Pictures of the playbook, wiki and notebook are left in storage.
 * Run it inside `enqueueWrite`.
 */
export async function resetJournalData(): Promise<void> {
  // Read the picture paths first: after the data is gone there is no way to know them.
  const data = await collectBackupData();
  const tradePictures = [...new Set(screenshotPaths(data.screenshots))];
  const noticePictures = [
    ...new Set(data.notices.flatMap((n) => [...n.images, ...n.parts.flatMap((p) => p.images)])),
  ];

  // Same order as a restore: parents first (their children go with them).
  await wipe("accounts");
  await wipe("journal_options");
  await wipe("playbook_pillars");
  await wipe("playbook_strategies");
  await wipe("market_notices");
  await wipe("wiki_entries");
  await wipe("notebook_entries");
  await wipe("notebook_folders");
  // One row per user: with no row, the screens show the empty / default state.
  await wipeOwnRow("life_discipline");
  await wipeOwnRow("playbook_settings");

  await removeScreenshotsQuietly(tradePictures);
  await removeNoticeImagesQuietly(noticePictures);
}
