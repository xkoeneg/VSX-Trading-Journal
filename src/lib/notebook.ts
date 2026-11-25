import { countWords, stripHtml } from "@/lib/notebook-html";
import type { JournalColor } from "@/types/trading";
import type {
  NoteSort,
  NotebookEditable,
  NotebookEntry,
  NotebookFolder,
  NotebookTemplate,
} from "@/types/notebook";

/** Smart views next to the folders. They are not real folder names (a folder name can't contain "__"). */
export const ALL_NOTES = "__all_notes__";
export const FAVORITES = "__favorites__";
export const RECENTLY_DELETED = "__recently_deleted__";
export const isSmartView = (view: string) =>
  view === ALL_NOTES || view === FAVORITES || view === RECENTLY_DELETED;

export const AUTOSAVE_MS = 500;

export const NOTEBOOK_TEMPLATES: readonly NotebookTemplate[] = [
  { id: "blank", name: "Blank note", description: "Start from scratch", bodyHtml: "" },
  {
    id: "daily-reflection",
    name: "Daily Reflection",
    description: "End-of-day trading reflection",
    bodyHtml:
      "<h3>What went well today?</h3><p><br></p><h3>What could improve?</h3><p><br></p><h3>Emotional state</h3><p><br></p>",
  },
  {
    id: "gratitude",
    name: "Gratitude List",
    description: "3 things you’re grateful for",
    bodyHtml: "<h3>Gratitude</h3><ol><li><br></li><li><br></li><li><br></li></ol>",
  },
  {
    id: "trade-postmortem",
    name: "Trade Post-Mortem",
    description: "Break down a specific trade",
    bodyHtml:
      "<h3>Setup</h3><p><br></p><h3>What I did right</h3><p><br></p><h3>What I did wrong</h3><p><br></p><h3>Lesson</h3><p><br></p>",
  },
];

/* ------------------------------ folders ------------------------------ */

export interface FolderNode {
  name: string;
  fullPath: string;
  children: FolderNode[];
}

/** Folder names are trimmed, one level per "/" and never empty or the sentinel. */
export const cleanFolderName = (raw: string) =>
  raw
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean)
    .join("/");

export const parentOf = (path: string) =>
  path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";

/** `path` after the folder `from` was renamed to `to` (the folder itself and everything under it follow). */
export const renamePath = (path: string, from: string, to: string) =>
  path === from ? to : path.startsWith(`${from}/`) ? `${to}${path.slice(from.length)}` : path;

export const isInFolder = (entryFolder: string, path: string) =>
  entryFolder === path || entryFolder.startsWith(`${path}/`);

/** The folders as a tree: a "/" in a name nests it, and a missing parent is made up. Siblings follow `position`. */
export function buildFolderTree(folders: readonly NotebookFolder[]): FolderNode[] {
  const root: FolderNode[] = [];
  const nodes = new Map<string, FolderNode>();
  const ordered = [...folders].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name),
  );
  for (const folder of ordered) {
    let path = "";
    let siblings = root;
    for (const part of folder.name.split("/")) {
      path = path ? `${path}/${part}` : part;
      let node = nodes.get(path);
      if (!node) {
        node = { name: part, fullPath: path, children: [] };
        nodes.set(path, node);
        siblings.push(node);
      }
      siblings = node.children;
    }
  }
  return root;
}

const COLORS: JournalColor[] = ["purple", "blue", "green", "pink", "amber", "slate"];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);

/** The colour a folder shows: the one picked, else a steady one made from its name. */
export function folderColorOf(path: string, folders: readonly NotebookFolder[]): JournalColor {
  const picked = folders.find((f) => f.name === path)?.color;
  if (picked && picked !== "none") return picked;
  return COLORS[hash(path) % COLORS.length] ?? "slate";
}

/**
 * Moves `from` in front of `to` among folders with the same parent, and returns the folders whose
 * `position` changed. Moving between different parents does nothing.
 */
export function reorderFolders(
  folders: readonly NotebookFolder[],
  from: string,
  to: string,
): NotebookFolder[] {
  if (from === to || parentOf(from) !== parentOf(to)) return [];
  const siblings = folders
    .filter((f) => f.deletedAt === null && parentOf(f.name) === parentOf(from))
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
  const moving = siblings.find((f) => f.name === from);
  if (!moving || !siblings.some((f) => f.name === to)) return [];
  const next = siblings.filter((f) => f.name !== from);
  next.splice(
    next.findIndex((f) => f.name === to),
    0,
    moving,
  );
  return next.flatMap((f, i) => (f.position === i ? [] : [{ ...f, position: i }]));
}

/* ------------------------------- notes ------------------------------- */

export const noteHeading = (e: Pick<NotebookEntry, "title" | "createdAt">) =>
  e.title.trim() !== ""
    ? e.title
    : new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(e.createdAt));

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

export const fullDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));

export const previewOf = (body: string, max = 110) => {
  const text = stripHtml(body);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

export const isOverdue = (iso: string | null, now = Date.now()) =>
  iso !== null && new Date(iso).getTime() < now;

export const allTagsOf = (entries: readonly NotebookEntry[]): string[] =>
  [...new Set(entries.filter((e) => e.deletedAt === null).flatMap((e) => e.tags))].sort((a, b) =>
    a.localeCompare(b),
  );

export interface NoteFilter {
  view: string;
  search: string;
  tag: string | null;
  sort: NoteSort;
  /** Folder names that are in the trash, so their notes show under the folder and not flat. */
  deletedFolders: readonly string[];
}

/** The notes the list shows for a view (a folder includes the notes of its sub-folders). */
export function visibleNotes(entries: readonly NotebookEntry[], f: NoteFilter): NotebookEntry[] {
  const trash = f.view === RECENTLY_DELETED;
  const pool = entries.filter((e) => {
    if (trash) {
      return e.deletedAt !== null && !f.deletedFolders.some((d) => isInFolder(e.folder, d));
    }
    if (e.deletedAt !== null) return false;
    if (f.view === ALL_NOTES) return true;
    if (f.view === FAVORITES) return e.favorite;
    return isInFolder(e.folder, f.view);
  });
  const q = f.search.trim().toLowerCase();
  const filtered = pool.filter((e) => {
    if (f.tag !== null && !e.tags.includes(f.tag)) return false;
    if (q === "") return true;
    return (
      e.title.toLowerCase().includes(q) ||
      stripHtml(e.body).toLowerCase().includes(q) ||
      e.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
  return filtered.sort((a, b) => {
    if (!trash && a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (f.sort === "title") return noteHeading(a).localeCompare(noteHeading(b));
    if (f.sort === "created") return b.createdAt.localeCompare(a.createdAt);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export const countInFolder = (entries: readonly NotebookEntry[], path: string) =>
  entries.filter((e) => e.deletedAt === null && isInFolder(e.folder, path)).length;

/** A new note's fields; the folder is the open folder (smart views file it under no folder). */
export const newNoteFields = (view: string, template?: NotebookTemplate): NotebookEditable => ({
  title: "",
  body: template?.bodyHtml ?? "",
  folder: isSmartView(view) ? "" : view,
  tags: [],
  color: "none",
  reminderAt: null,
});

/** Tag suggestions: known tags that contain what is typed and are not on the note yet. */
export const tagSuggestions = (all: readonly string[], have: readonly string[], typed: string) => {
  const t = typed.trim().toLowerCase();
  return all.filter((tag) => !have.includes(tag) && (t === "" || tag.toLowerCase().includes(t)));
};

const pad2 = (n: number) => String(n).padStart(2, "0");

/** An ISO time as "YYYY-MM-DDTHH:mm" in local time (what `DateTimePicker` reads); "" for none. */
export function isoToLocalInput(iso: string | null): string {
  if (iso === null) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** The other way round: a local "YYYY-MM-DDTHH:mm" to an ISO time, or null when empty or invalid. */
export function localInputToIso(value: string): string | null {
  if (value === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const WEEK_MS = 7 * 24 * 3_600_000;

export interface NotebookStats {
  notes: number;
  /** Notes edited in the last 7 days. */
  thisWeek: number;
  words: number;
  /** Reminders still to come, and those already past. */
  upcoming: number;
  overdue: number;
}

export function notebookStats(entries: readonly NotebookEntry[], now = Date.now()): NotebookStats {
  const live = entries.filter((e) => e.deletedAt === null);
  return {
    notes: live.length,
    thisWeek: live.filter((e) => now - new Date(e.updatedAt).getTime() < WEEK_MS).length,
    words: live.reduce((sum, e) => sum + countWords(e.body), 0),
    upcoming: live.filter((e) => e.reminderAt !== null && !isOverdue(e.reminderAt, now)).length,
    overdue: live.filter((e) => isOverdue(e.reminderAt, now)).length,
  };
}

/** "3 min read" at 200 words a minute (at least 1). */
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 200));
