import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { cleanFolderName, isInFolder, renamePath, reorderFolders } from "@/lib/notebook";
import { bodyImagePaths } from "@/lib/notebook-html";
import {
  deleteNotebookEntryRows,
  deleteNotebookFolderRows,
  upsertNotebookEntries,
  upsertNotebookFolders,
} from "@/lib/supabase/notebook-queries";
import {
  notebookEntriesKey,
  notebookEntriesQuery,
  notebookFoldersKey,
  notebookFoldersQuery,
} from "@/lib/supabase/notebook-query-options";
import { removeNoticeImagesQuietly } from "@/lib/supabase/notice-storage";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { NotebookEditable, NotebookEntry, NotebookFolder } from "@/types/notebook";
import type { JournalColor } from "@/types/trading";

const NO_ENTRIES: NotebookEntry[] = [];
const NO_FOLDERS: NotebookFolder[] = [];

/**
 * The user's notes and folders. Every change shows at once and is saved in the background (like the
 * journal's pick-lists). "Delete" moves to Recently Deleted; only the permanent deletes remove rows,
 * and then the pictures nobody else uses are deleted from storage too.
 */
export function useNotebook() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const entriesQuery = useQuery(notebookEntriesQuery(userId));
  const foldersQuery = useQuery(notebookFoldersQuery(userId));
  const eKey = useMemo(() => notebookEntriesKey(userId), [userId]);
  const fKey = useMemo(() => notebookFoldersKey(userId), [userId]);

  const readEntries = useCallback(
    () => queryClient.getQueryData<NotebookEntry[]>(eKey) ?? NO_ENTRIES,
    [queryClient, eKey],
  );
  const readFolders = useCallback(
    () => queryClient.getQueryData<NotebookFolder[]>(fKey) ?? NO_FOLDERS,
    [queryClient, fKey],
  );

  /** Shows the changed notes at once (matched by id, new ones are added) and saves them. */
  const commitEntries = useCallback(
    (changed: NotebookEntry[], fail = "Couldn't save the note") => {
      if (changed.length === 0) return;
      const byId = new Map(changed.map((e) => [e.id, e]));
      queryClient.setQueryData<NotebookEntry[]>(eKey, (prev = NO_ENTRIES) => {
        const next = prev.map((e) => byId.get(e.id) ?? e);
        const known = new Set(prev.map((e) => e.id));
        return [...changed.filter((e) => !known.has(e.id)), ...next];
      });
      write(() => upsertNotebookEntries(changed), fail, [eKey]);
    },
    [queryClient, eKey, write],
  );

  const commitFolders = useCallback(
    (changed: NotebookFolder[], fail = "Couldn't save the folder") => {
      if (changed.length === 0) return;
      const byId = new Map(changed.map((f) => [f.id, f]));
      queryClient.setQueryData<NotebookFolder[]>(fKey, (prev = NO_FOLDERS) => {
        const next = prev.map((f) => byId.get(f.id) ?? f);
        const known = new Set(prev.map((f) => f.id));
        return [...next, ...changed.filter((f) => !known.has(f.id))];
      });
      write(() => upsertNotebookFolders(changed), fail, [fKey]);
    },
    [queryClient, fKey, write],
  );

  /** Deletes pictures only when no other note (live or in the trash) still uses them. */
  const dropPictures = useCallback((removed: NotebookEntry[], remaining: NotebookEntry[]) => {
    const inUse = new Set(remaining.flatMap((e) => bodyImagePaths(e.body)));
    const gone = removed.flatMap((e) => bodyImagePaths(e.body)).filter((p) => !inUse.has(p));
    if (gone.length > 0) void removeNoticeImagesQuietly([...new Set(gone)]);
  }, []);

  const removeEntries = useCallback(
    (ids: string[]) => {
      const all = readEntries();
      const gone = new Set(ids);
      const removed = all.filter((e) => gone.has(e.id));
      if (removed.length === 0) return;
      const remaining = all.filter((e) => !gone.has(e.id));
      queryClient.setQueryData<NotebookEntry[]>(eKey, remaining);
      write(() => deleteNotebookEntryRows(removed.map((e) => e.id)), "Couldn't delete the note", [
        eKey,
      ]);
      dropPictures(removed, remaining);
    },
    [readEntries, queryClient, eKey, write, dropPictures],
  );

  /* ------------------------------- notes ------------------------------- */

  const addEntry = useCallback(
    (fields: NotebookEditable, extra: Partial<NotebookEntry> = {}): string => {
      const now = new Date().toISOString();
      const entry: NotebookEntry = {
        ...fields,
        id: crypto.randomUUID(),
        pinned: false,
        favorite: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        ...extra,
      };
      commitEntries([entry]);
      return entry.id;
    },
    [commitEntries],
  );

  const updateEntry = useCallback(
    (id: string, patch: Partial<NotebookEditable>) => {
      const old = readEntries().find((e) => e.id === id);
      if (old) commitEntries([{ ...old, ...patch, updatedAt: new Date().toISOString() }]);
    },
    [readEntries, commitEntries],
  );

  const flag = useCallback(
    (id: string, key: "pinned" | "favorite") => {
      const old = readEntries().find((e) => e.id === id);
      // Pinning or starring is not an edit: the note keeps its place in the "Updated" order.
      if (old)
        commitEntries([
          key === "pinned" ? { ...old, pinned: !old.pinned } : { ...old, favorite: !old.favorite },
        ]);
    },
    [readEntries, commitEntries],
  );

  const duplicateEntry = useCallback(
    (id: string): string | null => {
      const old = readEntries().find((e) => e.id === id);
      if (!old) return null;
      return addEntry(
        {
          title: old.title.trim() === "" ? "" : `${old.title} (copy)`,
          body: old.body,
          folder: old.folder,
          tags: old.tags,
          color: old.color,
          reminderAt: old.reminderAt,
        },
        { favorite: old.favorite },
      );
    },
    [readEntries, addEntry],
  );

  const moveEntries = useCallback(
    (ids: string[], folder: string) => {
      const set = new Set(ids);
      const now = new Date().toISOString();
      commitEntries(
        readEntries()
          .filter((e) => set.has(e.id) && e.folder !== folder)
          .map((e) => ({ ...e, folder, updatedAt: now })),
        "Couldn't move the notes",
      );
    },
    [readEntries, commitEntries],
  );

  const trashEntries = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      const now = new Date().toISOString();
      commitEntries(
        readEntries()
          .filter((e) => set.has(e.id) && e.deletedAt === null)
          .map((e) => ({ ...e, deletedAt: now })),
        "Couldn't delete the notes",
      );
    },
    [readEntries, commitEntries],
  );

  const restoreEntry = useCallback(
    (id: string) => {
      const old = readEntries().find((e) => e.id === id);
      if (!old) return;
      // A note whose folder is in the trash comes back under no folder.
      const trashed = readFolders().some(
        (f) => f.deletedAt !== null && isInFolder(old.folder, f.name),
      );
      commitEntries(
        [{ ...old, deletedAt: null, folder: trashed ? "" : old.folder }],
        "Couldn't restore the note",
      );
    },
    [readEntries, readFolders, commitEntries],
  );

  const deleteEntryForever = useCallback((id: string) => removeEntries([id]), [removeEntries]);

  /** Empties Recently Deleted: every trashed note and every trashed folder. */
  const emptyTrash = useCallback(() => {
    removeEntries(
      readEntries()
        .filter((e) => e.deletedAt !== null)
        .map((e) => e.id),
    );
    const folderIds = readFolders()
      .filter((f) => f.deletedAt !== null)
      .map((f) => f.id);
    if (folderIds.length > 0) {
      queryClient.setQueryData<NotebookFolder[]>(fKey, (prev = NO_FOLDERS) =>
        prev.filter((f) => f.deletedAt === null),
      );
      write(() => deleteNotebookFolderRows(folderIds), "Couldn't empty the trash", [fKey]);
    }
  }, [removeEntries, readEntries, readFolders, queryClient, fKey, write]);

  /* ------------------------------ folders ------------------------------ */

  /** Returns false when the name is empty or a folder with that name already exists. */
  const addFolder = useCallback(
    (rawName: string, color: JournalColor): boolean => {
      const name = cleanFolderName(rawName);
      const folders = readFolders();
      if (name === "" || folders.some((f) => f.name.toLowerCase() === name.toLowerCase()))
        return false;
      commitFolders([
        {
          id: crypto.randomUUID(),
          name,
          color,
          position: folders.reduce((m, f) => Math.max(m, f.position + 1), 0),
          deletedAt: null,
        },
      ]);
      return true;
    },
    [readFolders, commitFolders],
  );

  const setFolderColor = useCallback(
    (name: string, color: JournalColor) => {
      const existing = readFolders().find((f) => f.name === name);
      if (existing) {
        commitFolders([{ ...existing, color }]);
        return;
      }
      // A parent that only exists because of a "/" gets its own row the first time it is coloured.
      commitFolders([
        {
          id: crypto.randomUUID(),
          name,
          color,
          position: readFolders().reduce((m, f) => Math.max(m, f.position + 1), 0),
          deletedAt: null,
        },
      ]);
    },
    [readFolders, commitFolders],
  );

  /**
   * Renames (or moves) a folder: its sub-folders and every note in them follow. Returns false when
   * the new name is empty, already taken, or inside the folder itself; true when it was renamed
   * or unchanged.
   */
  const renameFolder = useCallback(
    (from: string, rawTo: string): boolean => {
      const to = cleanFolderName(rawTo);
      if (to === "") return false;
      if (to === from) return true;
      if (to.startsWith(`${from}/`)) return false;
      const folders = readFolders();
      const taken = folders.some(
        (f) =>
          f.deletedAt === null &&
          !isInFolder(f.name, from) &&
          f.name.toLowerCase() === to.toLowerCase(),
      );
      if (taken) return false;
      commitFolders(
        folders
          .filter((f) => isInFolder(f.name, from))
          .map((f) => ({ ...f, name: renamePath(f.name, from, to) })),
        "Couldn't rename the folder",
      );
      commitEntries(
        readEntries()
          .filter((e) => isInFolder(e.folder, from))
          .map((e) => ({ ...e, folder: renamePath(e.folder, from, to) })),
        "Couldn't rename the folder",
      );
      return true;
    },
    [readFolders, readEntries, commitFolders, commitEntries],
  );

  const moveFolder = useCallback(
    (from: string, to: string) =>
      commitFolders(reorderFolders(readFolders(), from, to), "Couldn't reorder"),
    [readFolders, commitFolders],
  );

  /** Moves a folder, its sub-folders and every note in them to Recently Deleted. */
  const trashFolder = useCallback(
    (path: string) => {
      const now = new Date().toISOString();
      commitFolders(
        readFolders()
          .filter((f) => f.deletedAt === null && isInFolder(f.name, path))
          .map((f) => ({ ...f, deletedAt: now })),
        "Couldn't delete the folder",
      );
      commitEntries(
        readEntries()
          .filter((e) => e.deletedAt === null && isInFolder(e.folder, path))
          .map((e) => ({ ...e, deletedAt: now })),
        "Couldn't delete the folder",
      );
    },
    [readFolders, readEntries, commitFolders, commitEntries],
  );

  const restoreFolder = useCallback(
    (path: string) => {
      commitFolders(
        readFolders()
          .filter((f) => f.deletedAt !== null && isInFolder(f.name, path))
          .map((f) => ({ ...f, deletedAt: null })),
        "Couldn't restore the folder",
      );
      commitEntries(
        readEntries()
          .filter((e) => e.deletedAt !== null && isInFolder(e.folder, path))
          .map((e) => ({ ...e, deletedAt: null })),
        "Couldn't restore the folder",
      );
    },
    [readFolders, readEntries, commitFolders, commitEntries],
  );

  const deleteFolderForever = useCallback(
    (path: string) => {
      const doomed = readFolders().filter((f) => f.deletedAt !== null && isInFolder(f.name, path));
      removeEntries(
        readEntries()
          .filter((e) => isInFolder(e.folder, path))
          .map((e) => e.id),
      );
      if (doomed.length === 0) return;
      const gone = new Set(doomed.map((f) => f.id));
      queryClient.setQueryData<NotebookFolder[]>(fKey, (prev = NO_FOLDERS) =>
        prev.filter((f) => !gone.has(f.id)),
      );
      write(() => deleteNotebookFolderRows(doomed.map((f) => f.id)), "Couldn't delete the folder", [
        fKey,
      ]);
    },
    [readFolders, readEntries, removeEntries, queryClient, fKey, write],
  );

  const entries = entriesQuery.data ?? NO_ENTRIES;
  const folders = foldersQuery.data ?? NO_FOLDERS;
  return {
    entries,
    folders,
    loading: entriesQuery.isPending || foldersQuery.isPending,
    addEntry,
    updateEntry,
    togglePin: (id: string) => flag(id, "pinned"),
    toggleFavorite: (id: string) => flag(id, "favorite"),
    duplicateEntry,
    moveEntries,
    trashEntries,
    restoreEntry,
    deleteEntryForever,
    emptyTrash,
    addFolder,
    setFolderColor,
    renameFolder,
    moveFolder,
    trashFolder,
    restoreFolder,
    deleteFolderForever,
  };
}
