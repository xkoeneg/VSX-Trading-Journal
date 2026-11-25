import { ChevronDown, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Page } from "@/components/common/page";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PAGES } from "@/config/pages";
import { FolderBar } from "@/features/notebook/folder-bar";
import { FolderDialog } from "@/features/notebook/folder-dialog";
import { NoteEditor } from "@/features/notebook/note-editor";
import { NotebookStatsRow } from "@/features/notebook/notebook-stats";
import { NotesGallery } from "@/features/notebook/notes-gallery";
import { QuickCapture } from "@/features/notebook/quick-capture";
import {
  ALL_NOTES,
  FAVORITES,
  NOTEBOOK_TEMPLATES,
  RECENTLY_DELETED,
  allTagsOf,
  countInFolder,
  isInFolder,
  newNoteFields,
  noteHeading,
  cleanFolderName,
  notebookStats,
  renamePath,
  visibleNotes,
} from "@/lib/notebook";
import { escapeHtml } from "@/lib/notebook-html";
import { useNotebook } from "@/providers/use-notebook";
import type { NoteSort, NotebookEntry, NotebookTemplate } from "@/types/notebook";

type Confirm =
  | { kind: "trashNote"; note: NotebookEntry }
  | { kind: "foreverNote"; note: NotebookEntry }
  | { kind: "trashFolder"; path: string }
  | { kind: "foreverFolder"; path: string }
  | { kind: "emptyTrash" }
  | { kind: "bulkDelete" };

const VIEW_TITLES: Record<string, string> = {
  [ALL_NOTES]: "All notes",
  [FAVORITES]: "Favorites",
  [RECENTLY_DELETED]: "Recently deleted",
};

/**
 * Notebook. The library is a quick-capture bar with template starters, four numbers, the folders
 * as chips and a masonry gallery of note cards that show a real preview of each note (search, tag
 * filter, sort, Grid / List, pages). Opening a note opens it in a big modal editor on top of the
 * library, so you never leave the page. Notes save by
 * themselves; deleting moves to Recently deleted, where you can restore or delete forever.
 */
export function NotebookPage() {
  const nb = useNotebook();
  const [view, setView] = useState(ALL_NOTES);
  const [openId, setOpenId] = useState<string | null>(null);
  const [focusTitleId, setFocusTitleId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<NoteSort>("updated");
  const [grid, setGrid] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<string | null>(null);

  const { entries, folders } = nb;
  const trash = view === RECENTLY_DELETED;
  const deletedFolders = useMemo(() => folders.filter((f) => f.deletedAt !== null), [folders]);
  const deletedNames = useMemo(() => deletedFolders.map((f) => f.name), [deletedFolders]);
  const tags = useMemo(() => allTagsOf(entries), [entries]);
  const visible = useMemo(
    () => visibleNotes(entries, { view, search, tag, sort, deletedFolders: deletedNames }),
    [entries, view, search, tag, sort, deletedNames],
  );
  const counts = useMemo(() => {
    const live = entries.filter((e) => e.deletedAt === null);
    const topDeleted = deletedFolders.filter(
      (f) => !deletedFolders.some((o) => o !== f && f.name.startsWith(`${o.name}/`)),
    );
    const looseTrash = entries.filter(
      (e) => e.deletedAt !== null && !deletedNames.some((d) => isInFolder(e.folder, d)),
    );
    return {
      all: live.length,
      favorites: live.filter((e) => e.favorite).length,
      trash: looseTrash.length + topDeleted.length,
      byFolder: (path: string) => countInFolder(entries, path),
    };
  }, [entries, deletedFolders, deletedNames]);

  const stats = useMemo(() => notebookStats(entries), [entries]);
  const open = entries.find((e) => e.id === openId) ?? null;
  const viewTitle = VIEW_TITLES[view] ?? view.split("/").pop() ?? view;

  const changeView = (next: string) => {
    setView(next);
    setSelectMode(false);
    setChecked(new Set());
  };

  const createNote = (template?: NotebookTemplate) => {
    const id = nb.addEntry(newNoteFields(view, template));
    if (view === RECENTLY_DELETED || view === FAVORITES) setView(ALL_NOTES);
    setSearch("");
    setTag(null);
    setSelectMode(false);
    setOpenId(id);
    setFocusTitleId(id);
    setTemplatesOpen(false);
  };

  /** Quick capture: the text becomes a note in the open folder without leaving the library. */
  const captureNote = (text: string) => {
    const id = nb.addEntry({
      ...newNoteFields(view),
      body: `<p>${escapeHtml(text).replace(/\n/g, "<br>")}</p>`,
    });
    if (view === RECENTLY_DELETED || view === FAVORITES) setView(ALL_NOTES);
    toast.success("Saved to your notes", {
      action: {
        label: "Open",
        onClick: () => {
          setOpenId(id);
          setFocusTitleId(null);
        },
      },
    });
  };

  const onOpen = (id: string) => {
    if (!selectMode) {
      setOpenId(id);
      setFocusTitleId(null);
      return;
    }
    setChecked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const exitSelect = () => {
    setSelectMode(false);
    setChecked(new Set());
  };

  const ask = (c: Confirm) => setConfirm(c);
  const describe = (c: Confirm) => {
    switch (c.kind) {
      case "trashNote":
        return {
          title: `Delete “${noteHeading(c.note)}”?`,
          description: "It moves to Recently deleted, where you can restore it.",
          label: "Move to trash",
          run: () => {
            nb.trashEntries([c.note.id]);
            if (openId === c.note.id) setOpenId(null);
          },
        };
      case "foreverNote":
        return {
          title: `Delete “${noteHeading(c.note)}” forever?`,
          description: "This deletes the note and its pictures. This can't be undone.",
          label: "Delete forever",
          run: () => {
            nb.deleteEntryForever(c.note.id);
            if (openId === c.note.id) setOpenId(null);
          },
        };
      case "trashFolder":
        return {
          title: `Delete the folder “${c.path}”?`,
          description: `The folder, its sub-folders and the ${counts.byFolder(c.path)} notes in them move to Recently deleted. You can restore them.`,
          label: "Move to trash",
          run: () => {
            nb.trashFolder(c.path);
            if (isInFolder(view, c.path)) changeView(ALL_NOTES);
          },
        };
      case "foreverFolder":
        return {
          title: `Delete the folder “${c.path}” forever?`,
          description: "This deletes the folder and every note in it. This can't be undone.",
          label: "Delete forever",
          run: () => nb.deleteFolderForever(c.path),
        };
      case "emptyTrash":
        return {
          title: "Empty Recently deleted?",
          description: "Every deleted note and folder is deleted forever. This can't be undone.",
          label: "Empty trash",
          run: () => nb.emptyTrash(),
        };
      case "bulkDelete":
        return {
          title: `Delete ${checked.size} notes?`,
          description: "They move to Recently deleted, where you can restore them.",
          label: "Move to trash",
          run: () => {
            nb.trashEntries([...checked]);
            exitSelect();
          },
        };
    }
  };
  const current = confirm ? describe(confirm) : null;

  const newNoteButton = (
    <div className="flex max-sm:hidden">
      <Button
        className="rounded-r-none shadow-[0_0_20px_-6px_var(--primary)]"
        onClick={() => createNote()}
      >
        <Plus className="size-4" />
        New note
      </Button>
      <Popover open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <PopoverTrigger asChild>
          <Button
            className="rounded-l-none border-l border-primary-foreground/20 px-2"
            aria-label="New note from a template"
            title="Templates"
          >
            <ChevronDown className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 p-1">
          {NOTEBOOK_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => createNote(t)}
              className="grid w-full gap-0.5 rounded-md px-2.5 py-2 text-left hover:bg-accent"
            >
              <span className="text-sm font-medium">{t.name}</span>
              <span className="text-xs text-muted-foreground">{t.description}</span>
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );

  return (
    <Page
      title={PAGES.notebook.title}
      subtitle={PAGES.notebook.description}
      actions={newNoteButton}
    >
      <div className="grid gap-4">
        <QuickCapture
          where={
            viewTitle === "Favorites" || viewTitle === "Recently deleted" ? "All notes" : viewTitle
          }
          onCapture={captureNote}
          onTemplate={createNote}
        />
        <div className="max-sm:hidden">
          <NotebookStatsRow stats={stats} />
        </div>
        <FolderBar
          view={view}
          onView={changeView}
          folders={folders}
          counts={counts}
          onAddFolder={nb.addFolder}
          onEditFolder={setEditingFolder}
          onTrashFolder={(path) => ask({ kind: "trashFolder", path })}
          onReorder={nb.moveFolder}
        />
        <NotesGallery
          title={viewTitle}
          notes={visible}
          loading={nb.loading}
          grid={grid}
          onGrid={setGrid}
          sort={sort}
          onSort={setSort}
          search={search}
          onSearch={setSearch}
          tags={tags}
          tag={tag}
          onTag={setTag}
          selectMode={selectMode}
          onSelectMode={(on) => (on ? setSelectMode(true) : exitSelect())}
          selectedIds={checked}
          onSelectAll={() =>
            setChecked(
              visible.every((n) => checked.has(n.id))
                ? new Set()
                : new Set(visible.map((n) => n.id)),
            )
          }
          trash={trash}
          folders={folders}
          deletedFolders={deletedFolders}
          noteCountIn={(path) =>
            entries.filter((e) => e.deletedAt !== null && isInFolder(e.folder, path)).length
          }
          hasAnyNotes={entries.length > 0}
          onNew={() => createNote()}
          onOpen={onOpen}
          onTogglePin={nb.togglePin}
          onToggleFavorite={nb.toggleFavorite}
          onTrash={(id) => {
            const note = entries.find((e) => e.id === id);
            if (note) ask({ kind: "trashNote", note });
          }}
          onRestore={nb.restoreEntry}
          onDeleteForever={(id) => {
            const note = entries.find((e) => e.id === id);
            if (note) ask({ kind: "foreverNote", note });
          }}
          onRestoreFolder={nb.restoreFolder}
          onDeleteFolderForever={(path) => ask({ kind: "foreverFolder", path })}
          onEmptyTrash={() => ask({ kind: "emptyTrash" })}
          onBulkMove={(folder) => {
            nb.moveEntries([...checked], folder);
            exitSelect();
          }}
          onBulkDelete={() => ask({ kind: "bulkDelete" })}
        />
      </div>

      {!open && (
        <Button
          type="button"
          size="icon"
          aria-label="New note"
          onClick={() => createNote()}
          className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 size-14 rounded-full shadow-[0_8px_30px_-6px_var(--primary)] sm:hidden"
        >
          <Plus className="size-6" />
        </Button>
      )}

      {open && (
        <NoteEditor
          key={open.id}
          entry={open}
          folders={folders}
          allTags={tags}
          autoFocusTitle={focusTitleId === open.id}
          onClose={() => setOpenId(null)}
          onUpdate={(patch) => nb.updateEntry(open.id, patch)}
          onTogglePin={() => nb.togglePin(open.id)}
          onToggleFavorite={() => nb.toggleFavorite(open.id)}
          onDuplicate={() => {
            const id = nb.duplicateEntry(open.id);
            if (id) {
              setOpenId(id);
              setFocusTitleId(null);
            }
          }}
          onTrash={() => ask({ kind: "trashNote", note: open })}
          onRestore={() => nb.restoreEntry(open.id)}
          onDeleteForever={() => ask({ kind: "foreverNote", note: open })}
        />
      )}

      <FolderDialog
        path={editingFolder}
        color={folders.find((f) => f.name === editingFolder)?.color ?? "none"}
        onOpenChange={(isOpen) => !isOpen && setEditingFolder(null)}
        onSave={(name, color) => {
          if (editingFolder === null) return false;
          const from = editingFolder;
          if (!nb.renameFolder(from, name)) return false;
          const to = cleanFolderName(name);
          const before = folders.find((f) => f.name === from)?.color ?? "none";
          if (color !== before) nb.setFolderColor(to, color);
          if (isInFolder(view, from)) setView(renamePath(view, from, to));
          return true;
        }}
      />

      <ConfirmDialog
        open={current !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={current?.title ?? ""}
        description={current?.description ?? ""}
        confirmLabel={current?.label ?? "Delete"}
        onConfirm={() => {
          current?.run();
          setConfirm(null);
        }}
      />
    </Page>
  );
}
