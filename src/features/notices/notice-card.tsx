import { ImageIcon, Images } from "lucide-react";
import { DeleteAction, EditAction, RowActions } from "@/components/common/row-actions";
import { TagChip } from "@/components/common/tag-chip";
import { NoticeImage } from "@/features/notices/notice-image";
import { noticeImagePaths } from "@/lib/notices";
import { toneTint } from "@/lib/tone";
import { CARD_HOVER } from "@/components/common/card-hover";
import { cn } from "@/lib/utils";
import type { JournalColor } from "@/types/trading";
import type { MarketNotice } from "@/types/notices";

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

/**
 * One notice in the gallery. The chart is the cover: the type sits on it as a small pill (green dot =
 * insight, red = trap, plus the 2px top bar), a counter shows when there are more pictures. Under it:
 * title, a two-line summary, then chips and the date. The whole card opens the notice; edit / delete
 * slide in on hover (always visible on touch).
 */
export function NoticeCard({
  notice,
  tagColor,
  onOpen,
  onEdit,
  onDelete,
}: {
  notice: MarketNotice;
  tagColor: (name: string) => JournalColor;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const trap = notice.type === "mistake";
  const pictures = noticeImagePaths(notice).length;
  return (
    <article
      className={cn(
        "group/actions surface-inset relative flex min-w-0 flex-col overflow-hidden",
        CARD_HOVER,
      )}
    >
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 z-10 h-0.5", trap ? "bg-loss" : "bg-profit")}
      />
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${notice.title}`}
        className="absolute inset-0 z-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />

      <div className="pointer-events-none relative aspect-[16/10] overflow-hidden bg-muted/50">
        {notice.images[0] ? (
          <NoticeImage path={notice.images[0]} alt={notice.title} thumb className="size-full" />
        ) : (
          <span className="grid size-full place-items-center bg-muted/50 text-muted-foreground">
            <span className="grid justify-items-center gap-1">
              <ImageIcon className="size-6" />
              <span className="text-[10px]">No screenshot</span>
            </span>
          </span>
        )}
        <span
          className={cn(
            "absolute top-2 right-2 rounded-md px-2 py-0.5 text-[10px] font-medium",
            toneTint(!trap),
          )}
        >
          {trap ? "Trap" : "Insight"}
        </span>
        {pictures > 1 && (
          <span className="num absolute top-2 left-2 inline-flex items-center gap-1 rounded-md border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground">
            <Images className="size-3" />
            {pictures}
          </span>
        )}
      </div>

      <div className="pointer-events-none grid flex-1 content-start gap-2.5 p-3">
        <div className="grid gap-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-sm leading-snug font-semibold tracking-tight">
              {notice.title}
            </h3>
            <div className="pointer-events-auto relative z-10 -mt-1 -mr-2 shrink-0">
              <RowActions>
                <EditAction label={`Edit ${notice.title}`} onClick={onEdit} />
                <DeleteAction label={`Delete ${notice.title}`} onClick={onDelete} />
              </RowActions>
            </div>
          </div>
          {notice.headline !== "" && (
            <p className="line-clamp-1 text-xs text-muted-foreground">{notice.headline}</p>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t pt-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {notice.session && <TagChip label={notice.session} color="blue" />}
            {notice.asset && <TagChip label={notice.asset} />}
            {notice.tags.slice(0, 1).map((t) => (
              <TagChip key={t} label={t} color={tagColor(t)} />
            ))}
            {notice.tags.length > 1 && (
              <span className="text-[11px] text-muted-foreground">+{notice.tags.length - 1}</span>
            )}
          </div>
          <span className="num shrink-0 text-[11px] text-muted-foreground">
            {shortDate(notice.createdAt)}
          </span>
        </div>
      </div>
    </article>
  );
}
