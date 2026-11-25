import {
  ArrowUpDown,
  Check,
  Filter,
  Folder,
  FolderInput,
  LayoutGrid,
  ListChecks,
  NotebookPen,
  Plus,
  RotateCcw,
  Rows3,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pager } from "@/components/common/pager";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FOLDER_TEXT } from "@/features/notebook/folder-colors";
import { NoteCard, NoteRow, type NoteItemProps } from "@/features/notebook/note-card";
import { buildFolderTree, folderColorOf, type FolderNode } from "@/lib/notebook";
import { cn } from "@/lib/utils";
import type { NoteSort, NotebookEntry, NotebookFolder } from "@/types/notebook";

const PAGE_SIZE = 9;

const SORTS: { value: NoteSort; label: string }[] = [
  { value: "updated", label: "Date edited" },
  { value: "created", label: "Date created" },
  { value: "title", label: "Title" },
];

const GRID = "columns-1 gap-4 sm:columns-2 xl:columns-3";

function Tool({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "size-8 rounded-lg text-muted-foreground",
        active && "bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary",
      )}
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function MoveRows({
  nodes,
  depth,
  folders,
  onPick,
}: {
  nodes: FolderNode[];
  depth: number;
  folders: readonly NotebookFolder[];
  onPick: (path: string) => void;
}) {
  return nodes.map((n) => (
    <div key={n.fullPath}>
      <button
        type="button"
        onClick={() => onPick(n.fullPath)}
        style={{ paddingLeft: 8 + depth * 14 }}
        className="flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left text-sm hover:bg-accent"
      >
        <Folder
          className={cn("size-3.5 shrink-0", FOLDER_TEXT[folderColorOf(n.fullPath, folders)])}
        />
        <span className="truncate">{n.name}</span>
      </button>
      <MoveRows nodes={n.children} depth={depth + 1} folders={folders} onPick={onPick} />
    </div>
  ));
}

/**
 * The notes of the open view as a gallery, laid out like the notice and wiki libraries: one
 * `SectionCard` with a search row, a tag filter, a sort list, Grid / List and Select mode, the notes
 * (pinned first, with their own label), and a `Pager` after 9. Select mode has a bulk bar (Move,
 * Delete). In Recently deleted: Restore / Delete on each note, the deleted folders on top and Empty trash.
 */
export function NotesGallery({
  title,
  notes,
  loading,
  grid,
  onGrid,
  sort,
  onSort,
  search,
  onSearch,
  tags,
  tag,
  onTag,
  selectMode,
  onSelectMode,
  selectedIds,
  onSelectAll,
  trash,
  folders,
  deletedFolders,
  noteCountIn,
  hasAnyNotes,
  onNew,
  onOpen,
  onTogglePin,
  onToggleFavorite,
  onTrash,
  onRestore,
  onDeleteForever,
  onRestoreFolder,
  onDeleteFolderForever,
  onEmptyTrash,
  onBulkMove,
  onBulkDelete,
}: {
  title: string;
  notes: NotebookEntry[];
  loading: boolean;
  grid: boolean;
  onGrid: (grid: boolean) => void;
  sort: NoteSort;
  onSort: (sort: NoteSort) => void;
  search: string;
  onSearch: (value: string) => void;
  tags: string[];
  tag: string | null;
  onTag: (tag: string | null) => void;
  selectMode: boolean;
  onSelectMode: (on: boolean) => void;
  selectedIds: ReadonlySet<string>;
  onSelectAll: () => void;
  trash: boolean;
  folders: readonly NotebookFolder[];
  deletedFolders: NotebookFolder[];
  noteCountIn: (path: string) => number;
  hasAnyNotes: boolean;
  onNew: () => void;
  onOpen: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onRestoreFolder: (path: string) => void;
  onDeleteFolderForever: (path: string) => void;
  onEmptyTrash: () => void;
  onBulkMove: (folder: string) => void;
  onBulkDelete: () => void;
}) {
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  useEffect(() => setPage(1), [title, search, tag, sort]);

  const live = useMemo(() => folders.filter((f) => f.deletedAt === null), [folders]);
  const tree = useMemo(() => buildFolderTree(live), [live]);
  const topDeleted = deletedFolders.filter(
    (f) => !deletedFolders.some((o) => o !== f && f.name.startsWith(`${o.name}/`)),
  );
  const pageCount = Math.max(1, Math.ceil(notes.length / PAGE_SIZE));
  const at = Math.min(page, pageCount);
  const shown = notes.slice((at - 1) * PAGE_SIZE, at * PAGE_SIZE);
  const pinned = trash ? [] : shown.filter((n) => n.pinned);
  const rest = trash ? shown : shown.filter((n) => !n.pinned);
  const allSelected = notes.length > 0 && notes.every((n) => selectedIds.has(n.id));
  const filtering = search.trim() !== "" || tag !== null;

  const itemProps = (n: NotebookEntry): NoteItemProps => ({
    note: n,
    folders,
    selectMode,
    checked: selectedIds.has(n.id),
    trash,
    onOpen: () => onOpen(n.id),
    onTogglePin: () => onTogglePin(n.id),
    onToggleFavorite: () => onToggleFavorite(n.id),
    onTrash: () => onTrash(n.id),
    onRestore: () => onRestore(n.id),
    onDeleteForever: () => onDeleteForever(n.id),
  });

  const list = (items: NotebookEntry[]) => (
    <ul className={grid ? GRID : "grid gap-2"}>
      {items.map((n) => (
        <li key={n.id} className={cn("min-w-0", grid && "mb-4 break-inside-avoid")}>
          {grid ? <NoteCard {...itemProps(n)} /> : <NoteRow {...itemProps(n)} />}
        </li>
      ))}
    </ul>
  );

  const label = (text: string) => (
    <h3 className="text-xs font-medium text-muted-foreground">{text}</h3>
  );

  return (
    <SectionCard
      title={title}
      meta={`${notes.length} ${notes.length === 1 ? "note" : "notes"}`}
      action={
        <div className="flex items-center gap-0.5">
          {!trash && (
            <Tool
              label={selectMode ? "Cancel selecting" : "Select notes"}
              active={selectMode}
              onClick={() => onSelectMode(!selectMode)}
            >
              <ListChecks className="size-4" />
            </Tool>
          )}
          <Tool
            label="Filter by tag"
            active={filterOpen || tag !== null}
            onClick={() => setFilterOpen((v) => !v)}
          >
            <Filter className="size-4" />
          </Tool>
          <Popover open={sortOpen} onOpenChange={setSortOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground"
                aria-label="Sort"
                title="Sort"
              >
                <ArrowUpDown className="size-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-40 p-1">
              {SORTS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => {
                    onSort(s.value);
                    setSortOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                >
                  {s.label}
                  {sort === s.value && <Check className="size-3.5 text-primary" />}
                </button>
              ))}
            </PopoverContent>
          </Popover>
          <Tool label={grid ? "List view" : "Grid view"} onClick={() => onGrid(!grid)}>
            {grid ? <Rows3 className="size-4" /> : <LayoutGrid className="size-4" />}
          </Tool>
        </div>
      }
    >
      {!hasAnyNotes && !loading && !trash ? (
        <button
          type="button"
          onClick={onNew}
          className="surface-inset grid w-full justify-items-center gap-3 border-dashed p-10 text-center transition-colors hover:border-primary/40"
        >
          <span className="grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
            <NotebookPen className="size-6" />
          </span>
          <span className="font-medium">Write your first note</span>
          <span className="max-w-sm text-sm text-muted-foreground">
            Reflections, trade post-mortems, ideas. Start blank or from a template.
          </span>
        </button>
      ) : (
        <div className="grid gap-4">
          <div className="relative">
            <Search
              aria-hidden
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              name="note-search"
              aria-label="Search notes"
              autoComplete="off"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search notes"
              className="pl-9"
            />
          </div>

          {filterOpen && (
            <div className="flex flex-wrap gap-1.5">
              {tags.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  No tags yet. Add one under a note's title.
                </span>
              ) : (
                tags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tag === t}
                    onClick={() => onTag(tag === t ? null : t)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      tag === t
                        ? "border-primary/40 bg-primary/15 text-primary"
                        : "border-transparent bg-secondary text-muted-foreground hover:text-foreground",
                    )}
                  >
                    #{t}
                  </button>
                ))
              )}
            </div>
          )}

          {selectMode && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-background/40 px-3 py-2 text-xs">
              <span className="num">{selectedIds.size} selected</span>
              <button type="button" onClick={onSelectAll} className="text-primary hover:underline">
                {allSelected ? "Select none" : "Select all"}
              </button>
              <span className="ml-auto flex items-center gap-1.5">
                <Popover open={moveOpen} onOpenChange={setMoveOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 bg-card px-2 text-xs"
                      disabled={selectedIds.size === 0}
                    >
                      <FolderInput className="size-3" /> Move
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="max-h-64 w-52 overflow-y-auto p-1">
                    <button
                      type="button"
                      onClick={() => {
                        onBulkMove("");
                        setMoveOpen(false);
                      }}
                      className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                    >
                      No folder
                    </button>
                    <MoveRows
                      nodes={tree}
                      depth={0}
                      folders={live}
                      onPick={(p) => {
                        onBulkMove(p);
                        setMoveOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 bg-card px-2 text-xs hover:text-loss"
                  disabled={selectedIds.size === 0}
                  onClick={onBulkDelete}
                >
                  <Trash2 className="size-3" /> Delete
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() => onSelectMode(false)}
                >
                  Cancel
                </Button>
              </span>
            </div>
          )}

          {trash && (notes.length > 0 || topDeleted.length > 0) && (
            <div className="flex items-center justify-between gap-3 rounded-lg border bg-background/40 px-3 py-2 text-xs text-muted-foreground">
              Notes here can be restored until you delete them forever.
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 bg-card px-2 text-xs hover:text-loss"
                onClick={onEmptyTrash}
              >
                <Trash2 className="size-3" /> Empty trash
              </Button>
            </div>
          )}

          {trash && topDeleted.length > 0 && (
            <div className="grid gap-2">
              {label("Deleted folders")}
              {topDeleted.map((f) => (
                <div key={f.id} className="surface-inset flex items-center gap-3 px-4 py-3">
                  <Folder
                    className={cn("size-4 shrink-0", FOLDER_TEXT[folderColorOf(f.name, folders)])}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name}</span>
                  <span className="num text-xs text-muted-foreground">
                    {noteCountIn(f.name)} notes
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 bg-card px-2 text-xs"
                    onClick={() => onRestoreFolder(f.name)}
                  >
                    <RotateCcw className="size-3" /> Restore
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 text-muted-foreground hover:text-loss"
                    aria-label={`Delete ${f.name} forever`}
                    onClick={() => onDeleteFolderForever(f.name)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((n) => (
                <div key={n} aria-hidden className="surface-inset h-44 animate-pulse" />
              ))}
            </div>
          ) : notes.length === 0 ? (
            <div className="surface-inset grid place-items-center gap-2 p-10 text-center text-sm text-muted-foreground">
              {filtering
                ? "No notes match."
                : trash
                  ? "Nothing in Recently deleted."
                  : "No notes in this folder yet."}
              {filtering ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearch("");
                    onTag(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <X className="size-3" /> Clear filters
                </button>
              ) : (
                !trash && (
                  <Button size="sm" onClick={onNew}>
                    <Plus className="size-4" /> New note
                  </Button>
                )
              )}
            </div>
          ) : (
            <>
              {pinned.length > 0 && (
                <div className="grid gap-2">
                  {label("Pinned")}
                  {list(pinned)}
                </div>
              )}
              {rest.length > 0 && (
                <div className="grid gap-2">
                  {pinned.length > 0 && label("Notes")}
                  {list(rest)}
                </div>
              )}
            </>
          )}
          <Pager page={at} pageSize={PAGE_SIZE} total={notes.length} onPageChange={setPage} />
        </div>
      )}
    </SectionCard>
  );
}
