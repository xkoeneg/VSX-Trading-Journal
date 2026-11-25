import { Bell, Check, Folder, Pin, PinOff, RotateCcw, Star, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { DeleteAction, EditAction, RowAction, RowActions } from "@/components/common/row-actions";
import { Button } from "@/components/ui/button";
import { FOLDER_TEXT } from "@/features/notebook/folder-colors";
import { NoticeImage } from "@/features/notices/notice-image";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { bodyImagePaths, previewHtmlOf } from "@/lib/notebook-html";
import { folderColorOf, isOverdue, noteHeading, previewOf, shortDate } from "@/lib/notebook";
import { cn } from "@/lib/utils";
import type { NotebookEntry, NotebookFolder } from "@/types/notebook";

export interface NoteItemProps {
  note: NotebookEntry;
  folders: readonly NotebookFolder[];
  selectMode: boolean;
  checked: boolean;
  trash: boolean;
  onOpen: () => void;
  onTogglePin: () => void;
  onToggleFavorite: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDeleteForever: () => void;
}

/**
 * The actions of a note's card or row, the same as every row in the journal: pin and favorite
 * (extra actions), then the pencil (opens the note to edit it) and the trash (asks first: the page
 * opens the confirmation). They take no room until the card / row (class `group/actions`) is
 * hovered or focused, and are always there on touch.
 */
function NoteActions({
  note,
  onOpen,
  onTogglePin,
  onToggleFavorite,
  onTrash,
}: Pick<NoteItemProps, "note" | "onOpen" | "onTogglePin" | "onToggleFavorite" | "onTrash">) {
  const name = noteHeading(note);
  return (
    <RowActions>
      <span className="max-sm:hidden">
        <RowAction
          icon={note.pinned ? PinOff : Pin}
          label={`${note.pinned ? "Unpin" : "Pin"} ${name}`}
          title={note.pinned ? "Unpin" : "Pin to the top"}
          onClick={onTogglePin}
        />
      </span>
      <span className="max-sm:hidden">
        <RowAction
          icon={Star}
          label={`${note.favorite ? "Remove from favorites" : "Add to favorites"}: ${name}`}
          title={note.favorite ? "Remove from favorites" : "Add to favorites"}
          onClick={onToggleFavorite}
        />
      </span>
      <EditAction label={`Edit ${name}`} title="Edit note" onClick={onOpen} />
      <DeleteAction label={`Delete ${name}`} title="Delete note" onClick={onTrash} />
    </RowActions>
  );
}

function Chips({ note, folders }: { note: NotebookEntry; folders: readonly NotebookFolder[] }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
      {note.folder !== "" && (
        <span className="inline-flex min-w-0 items-center gap-1">
          <Folder
            className={cn("size-3 shrink-0", FOLDER_TEXT[folderColorOf(note.folder, folders)])}
          />
          <span className="truncate">{note.folder.split("/").pop()}</span>
        </span>
      )}
      {note.tags.slice(0, 2).map((t) => (
        <span key={t}>#{t}</span>
      ))}
      {note.tags.length > 2 && <span>+{note.tags.length - 2}</span>}
    </div>
  );
}

/** What the note already is, shown even when the actions are hidden: pinned, favorite, reminder. */
function Flags({ note }: { note: NotebookEntry }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {note.pinned && <Pin aria-label="Pinned" className="size-3 text-primary" />}
      {note.favorite && <Star aria-label="Favorite" className="size-3 fill-chart-3 text-chart-3" />}
      {note.reminderAt && (
        <Bell
          aria-label="Reminder"
          className={cn("size-3", isOverdue(note.reminderAt) ? "text-loss" : "text-chart-3")}
        />
      )}
    </span>
  );
}

function TrashButtons({
  onRestore,
  onDeleteForever,
}: Pick<NoteItemProps, "onRestore" | "onDeleteForever">) {
  return (
    <div className="pointer-events-auto relative z-10 flex gap-1.5 pt-1">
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
    </div>
  );
}

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-5 shrink-0 place-items-center rounded-md border bg-background/80 backdrop-blur",
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-muted-foreground/40",
      )}
    >
      {checked && <Check className="size-3.5" />}
    </span>
  );
}

const trashDate = (note: NotebookEntry) =>
  note.deletedAt ? `Deleted ${shortDate(note.deletedAt)}` : shortDate(note.updatedAt);

/**
 * One note in the gallery: a picture from the note as the cover when it has one, a 2px bar in the
 * note's colour, the title, a real preview of the note (its headings, lists and checklists, faded at
 * the bottom) and a footer with the folder, tags and date. Pinned notes get a soft green outline.
 * The whole card opens the note; the actions are `RowActions` like everywhere else. In Select mode
 * a checkbox replaces them; in the trash the card has Restore and Delete.
 */
export function NoteCard(p: NoteItemProps) {
  const { note } = p;
  const cover = bodyImagePaths(note.body)[0];
  const html = useMemo(() => previewHtmlOf(note.body), [note.body]);
  return (
    <article
      className={cn(
        "group/actions surface-inset relative flex min-w-0 flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg",
        note.pinned &&
          "border-primary/30 shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_18%,transparent)]",
        p.checked && "border-primary/60",
      )}
    >
      {note.color !== "none" && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-0 top-0 z-10 h-0.5",
            JOURNAL_COLOR_STYLES[note.color].dot,
          )}
        />
      )}
      <button
        type="button"
        onClick={p.onOpen}
        aria-label={`${p.selectMode ? "Select" : "Open"} ${noteHeading(note)}`}
        className="absolute inset-0 z-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      {cover && (
        <div className="pointer-events-none aspect-[16/8] overflow-hidden bg-black/40">
          <NoticeImage
            path={cover}
            alt=""
            thumb
            className="size-full transition-transform duration-300 group-hover/actions:scale-[1.04]"
          />
        </div>
      )}
      <div className="pointer-events-none flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start gap-2">
          {p.selectMode && <Checkbox checked={p.checked} />}
          <h3 className="line-clamp-2 min-w-0 flex-1 leading-snug font-semibold tracking-tight">
            {noteHeading(note)}
          </h3>
          <Flags note={note} />
          {!p.selectMode && !p.trash && (
            <div className="pointer-events-auto relative z-10 -mt-1 -mr-2 shrink-0">
              <NoteActions
                note={note}
                onOpen={p.onOpen}
                onTogglePin={p.onTogglePin}
                onToggleFavorite={p.onToggleFavorite}
                onTrash={p.onTrash}
              />
            </div>
          )}
        </div>
        {html !== "" && (
          <div className="notebook-preview" dangerouslySetInnerHTML={{ __html: html }} />
        )}
        <div className="mt-1 flex items-center justify-between gap-3 border-t pt-2.5">
          <Chips note={note} folders={p.folders} />
          <span className="num shrink-0 text-[11px] text-muted-foreground">{trashDate(note)}</span>
        </div>
        {p.trash && <TrashButtons onRestore={p.onRestore} onDeleteForever={p.onDeleteForever} />}
      </div>
    </article>
  );
}

/** The compact form of a note for the list view: one row with the title, a one-line preview, the folder and the date. */
export function NoteRow(p: NoteItemProps) {
  const { note } = p;
  return (
    <div
      className={cn(
        "group/actions surface-inset relative flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:border-primary/40",
        p.checked && "border-primary/60",
      )}
    >
      {note.color !== "none" && (
        <span
          aria-hidden
          className={cn("absolute inset-y-0 left-0 w-0.5", JOURNAL_COLOR_STYLES[note.color].dot)}
        />
      )}
      <button
        type="button"
        onClick={p.onOpen}
        aria-label={`${p.selectMode ? "Select" : "Open"} ${noteHeading(note)}`}
        className="absolute inset-0 z-0 cursor-pointer rounded-[inherit] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      {p.selectMode && <Checkbox checked={p.checked} />}
      <div className="pointer-events-none grid min-w-0 flex-1 gap-0.5">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{noteHeading(note)}</span>
          <Flags note={note} />
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {previewOf(note.body, 140) || "No text yet"}
        </p>
      </div>
      <div className="pointer-events-none hidden max-w-[40%] shrink-0 sm:block">
        <Chips note={note} folders={p.folders} />
      </div>
      <span className="num pointer-events-none shrink-0 text-[11px] text-muted-foreground">
        {trashDate(note)}
      </span>
      {p.trash ? (
        <TrashButtons onRestore={p.onRestore} onDeleteForever={p.onDeleteForever} />
      ) : (
        !p.selectMode && (
          <div className="relative z-10 shrink-0">
            <NoteActions
              note={note}
              onOpen={p.onOpen}
              onTogglePin={p.onTogglePin}
              onToggleFavorite={p.onToggleFavorite}
              onTrash={p.onTrash}
            />
          </div>
        )
      )}
    </div>
  );
}
