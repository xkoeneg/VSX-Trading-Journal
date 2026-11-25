import { JOURNAL_COLORS, type JournalColor } from "@/types/trading";
import type { NotebookEntry, NotebookFolder } from "@/types/notebook";

/** Row shapes of `notebook_entries` / `notebook_folders` (see supabase/notebook.sql). */
export interface NotebookEntryRow {
  id: string;
  title: string;
  body: string;
  folder: string;
  tags: string[] | null;
  color: string;
  reminder_at: string | null;
  pinned: boolean;
  favorite: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotebookFolderRow {
  id: string;
  name: string;
  color: string;
  position: number;
  deleted_at: string | null;
}

// A colour this version doesn't know shows as "none" instead of breaking the page.
const colorOf = (c: string): JournalColor =>
  (JOURNAL_COLORS as readonly string[]).includes(c) ? (c as JournalColor) : "none";
const iso = (s: string | null) => (s === null ? null : new Date(s).toISOString());

export const entryFromRow = (r: NotebookEntryRow): NotebookEntry => ({
  id: r.id,
  title: r.title,
  body: r.body,
  folder: r.folder,
  tags: r.tags ?? [],
  color: colorOf(r.color),
  reminderAt: iso(r.reminder_at),
  pinned: r.pinned,
  favorite: r.favorite,
  deletedAt: iso(r.deleted_at),
  createdAt: new Date(r.created_at).toISOString(),
  updatedAt: new Date(r.updated_at).toISOString(),
});

/** `user_id` is not sent: the database fills it in. */
export const entryToRow = (e: NotebookEntry): NotebookEntryRow => ({
  id: e.id,
  title: e.title,
  body: e.body,
  folder: e.folder,
  tags: e.tags,
  color: e.color,
  reminder_at: e.reminderAt,
  pinned: e.pinned,
  favorite: e.favorite,
  deleted_at: e.deletedAt,
  created_at: e.createdAt,
  updated_at: e.updatedAt,
});

export const folderFromRow = (r: NotebookFolderRow): NotebookFolder => ({
  id: r.id,
  name: r.name,
  color: colorOf(r.color),
  position: r.position,
  deletedAt: iso(r.deleted_at),
});

export const folderToRow = (f: NotebookFolder): NotebookFolderRow => ({
  id: f.id,
  name: f.name,
  color: f.color,
  position: f.position,
  deleted_at: f.deletedAt,
});
