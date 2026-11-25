import { ChevronRight, FolderPlus, Star, StickyNote, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ColorSwatches } from "@/components/common/color-swatches";
import { DeleteAction, EditAction, RowActions } from "@/components/common/row-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDragReorder } from "@/features/playbook/use-drag-reorder";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import {
  ALL_NOTES,
  FAVORITES,
  RECENTLY_DELETED,
  buildFolderTree,
  folderColorOf,
  isInFolder,
  parentOf,
  type FolderNode,
} from "@/lib/notebook";
import { cn } from "@/lib/utils";
import type { NotebookFolder } from "@/types/notebook";
import type { JournalColor } from "@/types/trading";

const CHIP =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors";
const CHIP_BOX =
  "inline-flex h-8 shrink-0 items-center rounded-full border pl-3 pr-2.5 text-xs font-medium whitespace-nowrap transition-colors";
const on = "border-primary/40 bg-primary/15 text-primary";
const off = "border-border bg-card/80 text-muted-foreground hover:bg-card hover:text-foreground";

function SmartChip({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(CHIP, active ? on : off)}
    >
      {icon}
      {label}
      <span className="num opacity-60">{count}</span>
    </button>
  );
}

const findNode = (nodes: FolderNode[], path: string): FolderNode | null => {
  for (const n of nodes) {
    if (n.fullPath === path) return n;
    const inner = findNode(n.children, path);
    if (inner) return inner;
  }
  return null;
};

/**
 * The folders as one row of chips above the notes: the smart views first, then the folders, then a
 * "New folder" chip. Opening a folder with sub-folders shows them as a second row ("Trading ›").
 * Each folder chip has the same edit (pencil) and delete (trash) as every row in the journal, and
 * can be dragged onto a sibling to reorder.
 */
export function FolderBar({
  view,
  onView,
  folders,
  counts,
  onAddFolder,
  onEditFolder,
  onTrashFolder,
  onReorder,
}: {
  view: string;
  onView: (view: string) => void;
  folders: readonly NotebookFolder[];
  counts: { all: number; favorites: number; trash: number; byFolder: (path: string) => number };
  onAddFolder: (name: string, color: JournalColor) => boolean;
  onEditFolder: (path: string) => void;
  onTrashFolder: (path: string) => void;
  onReorder: (from: string, to: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<JournalColor>("none");
  const drag = useDragReorder(onReorder);
  const live = folders.filter((f) => f.deletedAt === null);
  const tree = buildFolderTree(live);

  // Second row: the children of the open folder, or its siblings when it has none.
  const open =
    view !== ALL_NOTES && view !== FAVORITES && view !== RECENTLY_DELETED
      ? findNode(tree, view)
      : null;
  const container = open
    ? open.children.length > 0
      ? open
      : findNode(tree, parentOf(open.fullPath))
    : null;

  const submit = () => {
    if (onAddFolder(name, color)) {
      setName("");
      setColor("none");
      setAdding(false);
    } else if (name.trim() !== "") {
      toast.error("A folder with that name already exists");
    }
  };

  const chip = (n: FolderNode) => {
    const active = view === n.fullPath || (isInFolder(view, n.fullPath) && n.children.length > 0);
    return (
      <div
        key={n.fullPath}
        {...drag.itemProps(n.fullPath)}
        className={cn(
          "group/actions",
          CHIP_BOX,
          active ? on : off,
          drag.dragId === n.fullPath && "opacity-40",
          drag.overId === n.fullPath && drag.dragId !== n.fullPath && "ring-2 ring-primary",
        )}
      >
        <button
          type="button"
          aria-pressed={active}
          onClick={() => onView(n.fullPath)}
          className="inline-flex items-center gap-1.5"
        >
          <span
            aria-hidden
            className={cn(
              "size-2 rounded-full",
              JOURNAL_COLOR_STYLES[folderColorOf(n.fullPath, live)].dot,
            )}
          />
          {n.name}
          <span className="num opacity-60">{counts.byFolder(n.fullPath)}</span>
        </button>
        <div className={cn(!active && "max-sm:hidden")}>
          <RowActions>
            <EditAction
              label={`Edit ${n.name}`}
              title="Edit folder"
              onClick={() => onEditFolder(n.fullPath)}
            />
            <DeleteAction
              label={`Delete ${n.name}`}
              title="Delete folder"
              onClick={() => onTrashFolder(n.fullPath)}
            />
          </RowActions>
        </div>
      </div>
    );
  };

  return (
    <nav aria-label="Folders" className="grid gap-2.5">
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        <SmartChip
          active={view === ALL_NOTES}
          icon={<StickyNote className="size-3.5" />}
          label="All notes"
          count={counts.all}
          onClick={() => onView(ALL_NOTES)}
        />
        <SmartChip
          active={view === FAVORITES}
          icon={<Star className="size-3.5 text-chart-3" />}
          label="Favorites"
          count={counts.favorites}
          onClick={() => onView(FAVORITES)}
        />
        <SmartChip
          active={view === RECENTLY_DELETED}
          icon={<Trash2 className="size-3.5" />}
          label="Recently deleted"
          count={counts.trash}
          onClick={() => onView(RECENTLY_DELETED)}
        />
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        {tree.map(chip)}
        <Popover open={adding} onOpenChange={setAdding}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                CHIP,
                "border-dashed border-border bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              <FolderPlus className="size-3.5" /> New folder
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="grid w-72 gap-3 p-3">
            <Input
              name="new-folder"
              aria-label="Folder name"
              autoComplete="off"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Folder name"
            />
            <p className="-mt-1 text-[11px] text-muted-foreground">
              Use “/” to nest, e.g. Trading/Setups.
            </p>
            <ColorSwatches value={color} onChange={setColor} />
            <Button type="button" size="sm" onClick={submit} disabled={name.trim() === ""}>
              Add folder
            </Button>
          </PopoverContent>
        </Popover>
      </div>
      {container && container.children.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto border-l-2 border-primary/30 pb-0.5 pl-3 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => onView(container.fullPath)}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {container.name} <ChevronRight className="size-3" />
          </button>
          {container.children.map(chip)}
        </div>
      )}
    </nav>
  );
}
