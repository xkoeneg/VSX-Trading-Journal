import { Compass, ListChecks, Star, Timer } from "lucide-react";
import { DeleteAction, EditAction, RowAction, RowActions } from "@/components/common/row-actions";
import { NoticeImage } from "@/features/notices/notice-image";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { categoryColor, summaryLine } from "@/lib/wiki";
import { CARD_HOVER } from "@/components/common/card-hover";
import { cn } from "@/lib/utils";
import type { WikiEntry } from "@/types/wiki";

/**
 * One concept in the library, built like the notice card: the diagram as the cover (or the big
 * catalogue code when there is none), the category as a pill on it and a 2px bar in its colour, the
 * pin star top-right, then the title, a one-line definition and a footer with the session, the
 * timeframe and the number of criteria. The whole card opens the concept; edit / delete slide in on
 * hover (always visible on touch).
 */
export function WikiCard({
  entry,
  code,
  onOpen,
  onEdit,
  onDelete,
  onTogglePin,
}: {
  entry: WikiEntry;
  code: string | undefined;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}) {
  const color = JOURNAL_COLOR_STYLES[categoryColor(entry.category)];
  const summary = summaryLine(entry.content, 140);
  const cover = entry.images[0];
  return (
    <article
      className={cn(
        "group/actions surface-inset relative flex min-w-0 flex-col overflow-hidden",
        CARD_HOVER,
      )}
    >
      <span aria-hidden className={cn("absolute inset-x-0 top-0 z-10 h-0.5", color.dot)} />
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${entry.title}`}
        className="absolute inset-0 z-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />

      <div className="pointer-events-none relative aspect-[16/10] overflow-hidden bg-muted/50">
        {cover ? (
          <NoticeImage path={cover} alt={entry.title} thumb className="size-full" />
        ) : (
          <div className="grid size-full place-items-center bg-gradient-to-br from-secondary to-background">
            <span className="num text-3xl font-semibold tracking-tight text-muted-foreground/30">
              {code}
            </span>
          </div>
        )}
        <span className="absolute top-2 left-2 inline-flex max-w-[70%] items-center gap-1.5 rounded-md border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground">
          <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", color.dot)} />
          <span className="truncate">{entry.category}</span>
        </span>
        {entry.pinned && (
          <span
            aria-label="Pinned"
            className="absolute top-2 right-2 grid size-6 place-items-center rounded-md border bg-card"
          >
            <Star className="size-3 fill-chart-3 text-chart-3" />
          </span>
        )}
      </div>

      <div className="pointer-events-none grid flex-1 content-start gap-2.5 p-3">
        <div className="grid gap-1">
          <div className="flex items-start justify-between gap-2">
            <div className="grid min-w-0 gap-0.5">
              {cover && code && (
                <span className="num text-[10px] text-muted-foreground">{code}</span>
              )}
              <h3 className="line-clamp-1 text-sm leading-snug font-semibold tracking-tight">
                {entry.title}
              </h3>
            </div>
            <div className="pointer-events-auto relative z-10 -mt-1 -mr-2 shrink-0">
              <RowActions>
                <RowAction
                  icon={Star}
                  label={`${entry.pinned ? "Unpin" : "Pin"} ${entry.title}`}
                  title={entry.pinned ? "Unpin" : "Pin to the top"}
                  onClick={onTogglePin}
                />
                <EditAction label={`Edit ${entry.title}`} onClick={onEdit} />
                <DeleteAction label={`Delete ${entry.title}`} onClick={onDelete} />
              </RowActions>
            </div>
          </div>
          {summary !== "" && (
            <p className="line-clamp-1 text-xs text-muted-foreground">{summary}</p>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t pt-2.5 text-[11px] text-muted-foreground">
          {entry.bestSession !== "" && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Compass className="size-3 shrink-0" />
              <span className="truncate">{entry.bestSession}</span>
            </span>
          )}
          {entry.timeframe !== "" && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Timer className="size-3 shrink-0" />
              <span className="num truncate">{entry.timeframe}</span>
            </span>
          )}
          <span className="num ml-auto inline-flex items-center gap-1">
            <ListChecks className="size-3" />
            {entry.keyRules.length}
          </span>
        </div>
      </div>
    </article>
  );
}
