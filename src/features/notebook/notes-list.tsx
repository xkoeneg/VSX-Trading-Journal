import {
  ArrowUpDown,
  Bell,
  Check,
  Filter,
  Folder,
  FolderInput,
  LayoutGrid,
  ListChecks,
  Pin,
  RotateCcw,
  Rows3,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FOLDER_TEXT } from "@/features/notebook/folder-colors";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import {
  buildFolderTree,
  folderColorOf,
  isOverdue,
  noteHeading,
  previewOf,
  shortDate,
  type FolderNode,
} from "@/lib/notebook";
import { cn } from "@/lib/utils";
import type { NoteSort, NotebookEntry, NotebookFolder } from "@/types/notebook";

const SORTS: { value: NoteSort; label: string }[] = [
  { value: "updated", label: "Date edited" },
  { value: "created", label: "Date created" },
  { value: "title", label: "Title" },
];

const IconBtn = ({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <Button
    type="button"
    variant="ghost"
    size="icon"
    className={cn("size-8 text-muted-foreground", active && "bg-accent text-foreground")}
    aria-label={label}
    aria-pressed={active}
    title={label}
    onClick={onClick}
  >
    {children}
  </Button>
);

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

function Item({
  note,
  grid,
  active,
  selectMode,
  checked,
  trash,
  folders,
  onOpen,
  onRestore,
  onDeleteForever,
}: {
  note: NotebookEntry;
  grid: boolean;
  active: boolean;
  selectMode: boolean;
  checked: boolean;
  trash: boolean;
  folders: readonly NotebookFolder[];
  onOpen: () => void;
  onRestore: () => void;
  onDeleteForever: () => void;
}) {
  const overdue = isOverdue(note.reminderAt);
  const preview = previewOf(note.body, grid ? 160 : 90);
  const meta = (
    <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-foreground">
      <span className="num shrink-0">
        {trash && note.deletedAt
          ? `Deleted ${shortDate(note.deletedAt)}`
          : shortDate(note.updatedAt)}
      </span>
      {note.folder !== "" && (
        <span className="flex min-w-0 items-center gap-1">
          <Folder
            className={cn("size-3 shrink-0", FOLDER_TEXT[folderColorOf(note.folder, folders)])}
          />
          <span className="truncate">{note.folder.split("/").pop()}</span>
        </span>
      )}
      {note.tags.slice(0, 2).map((t) => (
        <span key={t} className="shrink-0">
          #{t}
        </span>
      ))}
    </div>
  );
  const flags = (
    <span className="flex shrink-0 items-center gap-1">
      {note.pinned && <Pin aria-label="Pinned" className="size-3 text-primary" />}
      {note.favorite && <Star aria-label="Favorite" className="size-3 fill-chart-3 text-chart-3" />}
      {note.reminderAt && (
        <Bell
          aria-label="Reminder"
          className={cn("size-3", overdue ? "text-loss" : "text-chart-3")}
        />
      )}
    </span>
  );
  const check = selectMode && (
    <span
      aria-hidden
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded border",
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-muted-foreground/40",
      )}
    >
      {checked && <Check className="size-3" />}
    </span>
  );
  const dot = note.color !== "none" && (
    <span
      aria-hidden
      className={cn("size-2 shrink-0 rounded-full", JOURNAL_COLOR_STYLES[note.color].dot)}
    />
  );
  const trashActions = trash && (
    <span className="relative z-10 flex gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 bg-card px-2 text-xs"
        onClick={onRestore}
      >
        <RotateCcw className="size-3" /> Restore
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-xs text-muted-foreground hover:text-loss"
        onClick={onDeleteForever}
      >
        <Trash2 className="size-3" /> Delete
      </Button>
    </span>
  );

  return (
    <div
      className={cn(
        "relative min-w-0 transition-colors",
        grid ? "surface-inset hover:border-primary/40" : "rounded-lg",
        active && !grid && "bg-accent/60",
        !active && !grid && "hover:bg-accent/30",
        active && grid && "border-primary/50",
      )}
    >
      {active && !grid && (
        <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />
      )}
      {grid && note.color !== "none" && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-0 top-0 h-0.5 rounded-t-xl",
            JOURNAL_COLOR_STYLES[note.color].dot,
          )}
        />
      )}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${selectMode ? "Select" : "Open"} ${noteHeading(note)}`}
        aria-current={active ? "true" : undefined}
        className="absolute inset-0 z-0 rounded-[inherit] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      <div
        className={cn("pointer-events-none relative grid gap-1.5", grid ? "p-3" : "px-3.5 py-2.5")}
      >
        <div className="flex items-center gap-2">
          {check}
          {dot}
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{noteHeading(note)}</span>
          {flags}
        </div>
        {preview !== "" && (
          <p
            className={cn("text-xs text-muted-foreground", grid ? "line-clamp-4" : "line-clamp-1")}
          >
            {preview}
          </p>
        )}
        {meta}
        {trashActions && <div className="pointer-events-auto pt-1">{trashActions}</div>}
      </div>
    </div>
  );
}

/**
 * The middle pane: the open view's notes with search, a tag filter, a sort list, List / Grid, and a
 * Select mode with a bulk bar (Move, Delete). Pinned notes come first. In Recently deleted each note
 * has Restore / Delete, deleted folders are listed on top, and there is Empty trash.
 */
export function NotesList({
  title,
  notes,
  loading,
  selectedId,
  onOpen,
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
  selectedId: string | null;
  onOpen: (id: string) => void;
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
  onRestore: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onRestoreFolder: (path: string) => void;
  onDeleteFolderForever: (path: string) => void;
  onEmptyTrash: () => void;
  onBulkMove: (folder: string) => void;
  onBulkDelete: () => void;
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const live = useMemo(() => folders.filter((f) => f.deletedAt === null), [folders]);
  const tree = useMemo(() => buildFolderTree(live), [live]);
  const allSelected = notes.length > 0 && notes.every((n) => selectedIds.has(n.id));
  // Only top-level trashed folders: a trashed folder takes its sub-folders with it.
  const topDeleted = deletedFolders.filter(
    (f) => !deletedFolders.some((o) => o !== f && f.name.startsWith(`${o.name}/`)),
  );

  return (
    <div className="glass flex min-h-[24rem] min-w-0 flex-col overflow-hidden lg:h-full">
      <div className="grid gap-2 border-b p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate font-semibold tracking-tight">
            {title}{" "}
            <span className="num text-xs font-normal text-muted-foreground">{notes.length}</span>
          </h2>
          <div className="flex shrink-0 items-center">
            {!trash && (
              <IconBtn
                label={selectMode ? "Cancel selecting" : "Select notes"}
                active={selectMode}
                onClick={() => onSelectMode(!selectMode)}
              >
                <ListChecks className="size-4" />
              </IconBtn>
            )}
            <IconBtn
              label="Filter by tag"
              active={filterOpen || tag !== null}
              onClick={() => setFilterOpen((v) => !v)}
            >
              <Filter className="size-4" />
            </IconBtn>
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
            <IconBtn label={grid ? "List view" : "Grid view"} onClick={() => onGrid(!grid)}>
              {grid ? <Rows3 className="size-4" /> : <LayoutGrid className="size-4" />}
            </IconBtn>
          </div>
        </div>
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
            className="h-9 pl-9"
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
                    "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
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
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-background/40 px-2.5 py-1.5 text-xs">
            <span className="num">{selectedIds.size} selected</span>
            <button type="button" onClick={onSelectAll} className="text-primary hover:underline">
              {allSelected ? "Select none" : "Select all"}
            </button>
            <span className="ml-auto flex items-center gap-1">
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
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 justify-self-start bg-card text-xs hover:text-loss"
            onClick={onEmptyTrash}
          >
            <Trash2 className="size-3.5" /> Empty trash
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {trash && topDeleted.length > 0 && (
          <div className="mb-2 grid gap-1">
            <h3 className="px-2 pt-1 text-xs font-medium text-muted-foreground">Deleted folders</h3>
            {topDeleted.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-2 rounded-lg border bg-background/40 px-3 py-2"
              >
                <Folder
                  className={cn("size-4 shrink-0", FOLDER_TEXT[folderColorOf(f.name, folders)])}
                />
                <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
                <span className="num text-xs text-muted-foreground">{noteCountIn(f.name)}</span>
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
          <div className="grid gap-2">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} aria-hidden className="h-16 animate-pulse rounded-lg bg-muted/50" />
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="grid place-items-center gap-1 px-4 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              {search.trim() !== "" || tag !== null
                ? "No notes match."
                : trash
                  ? "Nothing in Recently deleted."
                  : "No notes here yet."}
            </p>
            {(search.trim() !== "" || tag !== null) && (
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
            )}
          </div>
        ) : (
          <ul className={cn("grid gap-1", grid && "grid-cols-2 gap-2")}>
            {notes.map((n) => (
              <li key={n.id} className="min-w-0">
                <Item
                  note={n}
                  grid={grid}
                  active={n.id === selectedId && !selectMode}
                  selectMode={selectMode}
                  checked={selectedIds.has(n.id)}
                  trash={trash}
                  folders={folders}
                  onOpen={() => onOpen(n.id)}
                  onRestore={() => onRestore(n.id)}
                  onDeleteForever={() => onDeleteForever(n.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
