import { useDroppable } from "@dnd-kit/core";
import { ClipboardPaste, ImagePlus, StickyNote } from "lucide-react";
import { useRef, useState } from "react";
import { pasteFromClipboard } from "@/features/trades/paste-from-clipboard";
import { ShotGrid } from "@/features/trades/shot-grid";
import { Textarea } from "@/components/ui/textarea";
import type { ScreenshotDraft } from "@/features/trades/use-screenshot-draft";
import { shotsOf } from "@/lib/draft-shots";
import { SCREENSHOT_TYPES } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils";
import { TIMEFRAME_LABELS, type TradeTimeframe } from "@/types/trading";

/**
 * One timeframe of the Charts tab: its pictures (drag to reorder, click to view), a note for that
 * timeframe only, and ways to add more (paste after clicking the card, drop files, or pick files).
 * `copyHere` is true while a picture from another timeframe is held over this card.
 */
export function TimeframeCard({
  timeframe,
  draft,
  copyHere,
}: {
  timeframe: TradeTimeframe;
  draft: ScreenshotDraft;
  copyHere: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const label = TIMEFRAME_LABELS[timeframe];
  const shots = shotsOf(draft.items, timeframe);
  const isActive = draft.active === timeframe;
  const note = draft.notes[timeframe];
  // The note stays tucked away until asked for (or when there already is one).
  const [noteOpen, setNoteOpen] = useState(note.trim() !== "");
  const { setNodeRef } = useDroppable({ id: `card-${timeframe}`, data: { timeframe } });

  return (
    <div
      ref={setNodeRef}
      // Focusable, so a Ctrl+V after clicking the card is delivered to the form.
      tabIndex={0}
      onClick={(e) => {
        draft.setActive(timeframe);
        if (e.target === e.currentTarget) e.currentTarget.focus();
      }}
      onFocus={() => draft.setActive(timeframe)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        draft.setActive(timeframe);
        draft.add(timeframe, Array.from(e.dataTransfer.files));
      }}
      className={cn(
        "surface-inset grid content-start gap-2 p-3 outline-none transition-shadow",
        isActive && "ring-2 ring-primary/60",
        copyHere && "ring-2 ring-primary",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{label}</p>
        <div className="flex items-center gap-1.5">
          {copyHere && <span className="text-xs font-medium text-primary">Drop to copy here</span>}
          <span className="num text-xs text-muted-foreground">{shots.length}</span>
          <button
            type="button"
            aria-label={noteOpen ? `Hide ${label} note` : `Add ${label} note`}
            aria-pressed={noteOpen}
            title={noteOpen ? "Hide note" : note.trim() === "" ? "Add a note" : "Show note"}
            onClick={() => setNoteOpen((v) => !v)}
            className={cn(
              "relative grid size-7 place-items-center rounded-md border bg-background/40 text-muted-foreground transition-colors hover:text-foreground",
              noteOpen && "text-foreground",
            )}
          >
            <StickyNote className="size-4" />
            {note.trim() !== "" && (
              <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-primary" />
            )}
          </button>
          <button
            type="button"
            aria-label={`Paste ${label} screenshot`}
            title="Paste the picture you copied"
            onClick={() => void pasteFromClipboard(draft, timeframe)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-background/40 px-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ClipboardPaste className="size-3.5" />
            Paste
          </button>
          <button
            type="button"
            aria-label={`Add ${label} screenshots`}
            title="Pick image files"
            onClick={() => input.current?.click()}
            className="grid size-7 place-items-center rounded-md border bg-background/40 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ImagePlus className="size-4" />
          </button>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          accept={SCREENSHOT_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            draft.add(timeframe, Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </div>
      {/* Always posted with the form, whether or not the note box is open. */}
      <input type="hidden" name={`chartNote-${timeframe}`} value={note} />
      {noteOpen && (
        <Textarea
          autoFocus={note === ""}
          aria-label={`${label} notes`}
          rows={2}
          placeholder={`Notes for ${label} only…`}
          value={note}
          onChange={(e) => draft.setNote(timeframe, e.target.value)}
          className="max-h-40 resize-y text-sm"
        />
      )}
      {shots.length > 0 ? (
        <ShotGrid shots={shots} label={label} onRemove={draft.remove} />
      ) : (
        <button
          type="button"
          aria-label={`Pick ${label} screenshots`}
          onClick={() => input.current?.click()}
          className="grid aspect-video w-full place-items-center rounded-md border border-dashed text-muted-foreground/60 transition-colors hover:text-muted-foreground"
        >
          <ImagePlus className="size-6" />
        </button>
      )}
    </div>
  );
}
