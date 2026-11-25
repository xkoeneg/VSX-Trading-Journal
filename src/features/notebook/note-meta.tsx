import { Bell, Check, Folder, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ColorSwatches } from "@/components/common/color-swatches";
import { DateTimePicker } from "@/components/common/date-time-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import {
  buildFolderTree,
  folderColorOf,
  fullDateTime,
  isOverdue,
  isoToLocalInput,
  localInputToIso,
  tagSuggestions,
  type FolderNode,
} from "@/lib/notebook";
import { cn } from "@/lib/utils";
import type { NotebookEditable, NotebookEntry, NotebookFolder } from "@/types/notebook";

const PILL =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-transparent bg-secondary/60 px-3 text-xs transition-colors hover:border-border hover:bg-secondary disabled:pointer-events-none disabled:opacity-70";

function FolderRows({
  nodes,
  depth,
  current,
  folders,
  onPick,
}: {
  nodes: FolderNode[];
  depth: number;
  current: string;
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
        <span
          aria-hidden
          className={cn(
            "size-2 shrink-0 rounded-full",
            JOURNAL_COLOR_STYLES[folderColorOf(n.fullPath, folders)].dot,
          )}
        />
        <span className="flex-1 truncate">{n.name}</span>
        {current === n.fullPath && <Check className="size-3.5 text-primary" />}
      </button>
      <FolderRows
        nodes={n.children}
        depth={depth + 1}
        current={current}
        folders={folders}
        onPick={onPick}
      />
    </div>
  ));
}

/**
 * The row under the note title: its folder, its tags (with suggestions from the other notes), its
 * colour and its reminder. Everything saves at once. In Recently Deleted it is read-only.
 */
export function NoteMeta({
  entry,
  folders,
  allTags,
  readOnly,
  onChange,
}: {
  entry: NotebookEntry;
  folders: readonly NotebookFolder[];
  allTags: string[];
  readOnly: boolean;
  onChange: (patch: Partial<NotebookEditable>) => void;
}) {
  const [folderOpen, setFolderOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [typed, setTyped] = useState("");
  const live = useMemo(() => folders.filter((f) => f.deletedAt === null), [folders]);
  const tree = useMemo(() => buildFolderTree(live), [live]);
  const suggestions = tagSuggestions(allTags, entry.tags, typed).slice(0, 6);
  const overdue = isOverdue(entry.reminderAt);

  const commitTag = (raw?: string) => {
    const tag = (raw ?? typed).trim().replace(/^#/, "");
    if (tag !== "" && !entry.tags.includes(tag)) onChange({ tags: [...entry.tags, tag] });
    setTyped("");
    setAdding(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popover open={folderOpen} onOpenChange={setFolderOpen}>
        <PopoverTrigger asChild>
          <button type="button" disabled={readOnly} className={PILL} aria-label="Move to a folder">
            <Folder className="size-3.5 text-muted-foreground" />
            <span className="max-w-40 truncate">
              {entry.folder === "" ? "No folder" : entry.folder}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-h-72 w-56 overflow-y-auto p-1">
          <button
            type="button"
            onClick={() => {
              onChange({ folder: "" });
              setFolderOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
          >
            No folder
            {entry.folder === "" && <Check className="size-3.5 text-primary" />}
          </button>
          <FolderRows
            nodes={tree}
            depth={0}
            current={entry.folder}
            folders={live}
            onPick={(path) => {
              onChange({ folder: path });
              setFolderOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>

      <Popover open={colorOpen} onOpenChange={setColorOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={readOnly}
            className={PILL}
            aria-label="Note colour"
            title="Note colour"
          >
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full", JOURNAL_COLOR_STYLES[entry.color].dot)}
            />
            Colour
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-3">
          <ColorSwatches
            value={entry.color}
            onChange={(color) => {
              onChange({ color });
              setColorOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>

      <Popover open={reminderOpen} onOpenChange={setReminderOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={readOnly}
            className={cn(
              PILL,
              entry.reminderAt &&
                (overdue ? "border-loss/40 text-loss" : "border-chart-3/40 text-chart-3"),
            )}
            aria-label="Reminder"
          >
            <Bell className="size-3.5" />
            {entry.reminderAt ? fullDateTime(entry.reminderAt) : "Reminder"}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="grid w-72 gap-2 p-3">
          <DateTimePicker
            name="note-reminder"
            value={isoToLocalInput(entry.reminderAt)}
            onChange={(v) => onChange({ reminderAt: localInputToIso(v) })}
            placeholder="Pick a date and time"
          />
          {entry.reminderAt && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-start text-muted-foreground hover:text-loss"
              onClick={() => {
                onChange({ reminderAt: null });
                setReminderOpen(false);
              }}
            >
              <X className="size-4" /> Clear reminder
            </Button>
          )}
        </PopoverContent>
      </Popover>

      {entry.tags.map((t) => (
        <span
          key={t}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-primary/10 pr-1.5 pl-3 text-xs text-primary"
        >
          #{t}
          {!readOnly && (
            <button
              type="button"
              aria-label={`Remove tag ${t}`}
              onClick={() => onChange({ tags: entry.tags.filter((x) => x !== t) })}
              className="grid size-5 place-items-center rounded-full text-primary/70 hover:bg-primary/20 hover:text-primary"
            >
              <X className="size-3" />
            </button>
          )}
        </span>
      ))}
      {!readOnly &&
        (adding ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <Input
              name="note-tag"
              aria-label="New tag"
              autoComplete="off"
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitTag();
                } else if (e.key === "Escape") {
                  setTyped("");
                  setAdding(false);
                }
              }}
              onBlur={() => typed.trim() === "" && setAdding(false)}
              placeholder="Tag"
              className="h-8 w-28 rounded-full px-3 text-xs"
            />
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitTag(s)}
                className="h-8 rounded-full border border-dashed px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                #{s}
              </button>
            ))}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className={cn(PILL, "border-dashed text-muted-foreground")}
          >
            <Plus className="size-3.5" /> Tag
          </button>
        ))}
    </div>
  );
}
