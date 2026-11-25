import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderPlus,
  Palette,
  Star,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ColorSwatches } from "@/components/common/color-swatches";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FOLDER_TEXT } from "@/features/notebook/folder-colors";
import { useDragReorder } from "@/features/playbook/use-drag-reorder";
import {
  ALL_NOTES,
  FAVORITES,
  RECENTLY_DELETED,
  buildFolderTree,
  folderColorOf,
  type FolderNode,
} from "@/lib/notebook";
import { cn } from "@/lib/utils";
import type { NotebookFolder } from "@/types/notebook";
import type { JournalColor } from "@/types/trading";

const ROW =
  "relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors";

function Row({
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
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={cn(ROW, active ? "bg-accent/60" : "text-foreground/90 hover:bg-accent/30")}
    >
      {active && (
        <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />
      )}
      {icon}
      <span className="flex-1 truncate">{label}</span>
      <span className="num text-xs text-muted-foreground">{count}</span>
    </button>
  );
}

/**
 * The left rail: the smart views (All notes, Favorites, Recently deleted) and the folder tree. A
 * folder shows its sub-folders (a "/" in the name nests it), a colour you can change, its note count
 * and, on hover, Colour and Delete (to Recently Deleted). Drag a folder onto a sibling to reorder.
 */
export function FoldersRail({
  view,
  onView,
  folders,
  counts,
  onAddFolder,
  onColor,
  onTrashFolder,
  onReorder,
}: {
  view: string;
  onView: (view: string) => void;
  folders: readonly NotebookFolder[];
  counts: { all: number; favorites: number; trash: number; byFolder: (path: string) => number };
  onAddFolder: (name: string, color: JournalColor) => boolean;
  onColor: (path: string, color: JournalColor) => void;
  onTrashFolder: (path: string) => void;
  onReorder: (from: string, to: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<JournalColor>("none");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const drag = useDragReorder(onReorder);
  const live = folders.filter((f) => f.deletedAt === null);
  const tree = buildFolderTree(live);

  const submit = () => {
    if (onAddFolder(name, color)) {
      setName("");
      setColor("none");
      setAdding(false);
    } else if (name.trim() !== "") {
      toast.error("A folder with that name already exists");
    }
  };

  const toggle = (path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(path)) next.add(path);
      return next;
    });

  const renderNode = (node: FolderNode, depth: number): ReactNode => {
    const active = view === node.fullPath;
    const open = !collapsed.has(node.fullPath);
    return (
      <div key={node.fullPath}>
        <div
          {...drag.itemProps(node.fullPath)}
          style={{ paddingLeft: depth * 14 }}
          className={cn(
            "group/actions rounded-lg",
            drag.dragId === node.fullPath && "opacity-40",
            drag.overId === node.fullPath && drag.dragId !== node.fullPath && "ring-2 ring-primary",
          )}
        >
          <div className={cn(ROW, "py-1.5", active ? "bg-accent/60" : "hover:bg-accent/30")}>
            {active && (
              <span
                aria-hidden
                className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
              />
            )}
            {node.children.length > 0 ? (
              <button
                type="button"
                aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
                aria-expanded={open}
                onClick={() => toggle(node.fullPath)}
                className="-ml-1 grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
              >
                {open ? (
                  <ChevronDown className="size-3.5" />
                ) : (
                  <ChevronRight className="size-3.5" />
                )}
              </button>
            ) : (
              <span aria-hidden className="-ml-1 size-5 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => onView(node.fullPath)}
              aria-current={active ? "true" : undefined}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <Folder
                className={cn("size-4 shrink-0", FOLDER_TEXT[folderColorOf(node.fullPath, live)])}
              />
              <span className="truncate">{node.name}</span>
            </button>
            <span className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/actions:opacity-100 focus-within:opacity-100 max-lg:opacity-100">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-6 text-muted-foreground"
                    aria-label={`Colour of ${node.name}`}
                    title="Colour"
                  >
                    <Palette className="size-3.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-3">
                  <ColorSwatches
                    value={live.find((f) => f.name === node.fullPath)?.color ?? "none"}
                    onChange={(c) => onColor(node.fullPath, c)}
                  />
                </PopoverContent>
              </Popover>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6 text-muted-foreground hover:text-loss"
                aria-label={`Delete ${node.name}`}
                title="Delete"
                onClick={() => onTrashFolder(node.fullPath)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </span>
            <span className="num text-xs text-muted-foreground group-hover/actions:hidden max-lg:hidden">
              {counts.byFolder(node.fullPath)}
            </span>
          </div>
        </div>
        {open && node.children.map((c) => renderNode(c, depth + 1))}
      </div>
    );
  };

  return (
    <aside className="glass flex min-h-0 flex-col overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)]">
      <nav aria-label="Views" className="grid gap-0.5 p-2">
        <Row
          active={view === ALL_NOTES}
          icon={<StickyNote className="size-4 text-muted-foreground" />}
          label="All notes"
          count={counts.all}
          onClick={() => onView(ALL_NOTES)}
        />
        <Row
          active={view === FAVORITES}
          icon={<Star className="size-4 text-chart-3" />}
          label="Favorites"
          count={counts.favorites}
          onClick={() => onView(FAVORITES)}
        />
        <Row
          active={view === RECENTLY_DELETED}
          icon={<Trash2 className="size-4 text-muted-foreground" />}
          label="Recently deleted"
          count={counts.trash}
          onClick={() => onView(RECENTLY_DELETED)}
        />
      </nav>

      <div className="flex items-center justify-between border-t px-4 pt-3 pb-1">
        <h3 className="text-xs font-medium text-muted-foreground">Folders</h3>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground"
          aria-label="New folder"
          title="New folder"
          onClick={() => setAdding((v) => !v)}
        >
          {adding ? <X className="size-3.5" /> : <FolderPlus className="size-3.5" />}
        </Button>
      </div>

      {adding && (
        <div className="mx-2 mb-1 grid gap-2 rounded-lg border bg-background/40 p-2.5">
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
              } else if (e.key === "Escape") setAdding(false);
            }}
            placeholder="Name (Trading/Setups nests)"
            className="h-8 text-sm"
          />
          <ColorSwatches value={color} onChange={setColor} />
          <Button type="button" size="sm" onClick={submit} disabled={name.trim() === ""}>
            Add folder
          </Button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {tree.length === 0 && !adding ? (
          <p className="px-3 py-4 text-xs text-muted-foreground">
            No folders yet. Notes can live without one.
          </p>
        ) : (
          tree.map((n) => renderNode(n, 0))
        )}
      </div>
    </aside>
  );
}
