import type { JournalColor } from "@/types/trading";

/**
 * One note. `body` is a small HTML fragment made by the editor; pictures in it are
 * `<img data-path="…">` (a path in the private `notice-images` bucket), never the picture itself.
 * `folder` is a path like "Trading/Setups"; "" means no folder. A note in the trash has `deletedAt`.
 */
export interface NotebookEntry {
  id: string;
  title: string;
  body: string;
  folder: string;
  tags: string[];
  /** The colour of the note's edge in the list; "none" for no colour. */
  color: JournalColor;
  reminderAt: string | null;
  pinned: boolean;
  favorite: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The parts of a note the editor changes. */
export type NotebookEditable = Pick<
  NotebookEntry,
  "title" | "body" | "folder" | "tags" | "color" | "reminderAt"
>;

/** A folder. `name` is its full path ("Trading/Setups"); a child is nested under its parent in the tree. */
export interface NotebookFolder {
  id: string;
  name: string;
  color: JournalColor;
  position: number;
  deletedAt: string | null;
}

export type NoteSort = "updated" | "title" | "created";

/** A starting point for "New note". */
export interface NotebookTemplate {
  id: string;
  name: string;
  description: string;
  bodyHtml: string;
}
