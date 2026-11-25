import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X } from "lucide-react";
import { useState } from "react";
import { ImageViewer } from "@/features/trades/image-viewer";
import { TradeScreenshot as SavedShot } from "@/features/trades/trade-screenshot";
import type { DraftShot } from "@/lib/draft-shots";
import { cn } from "@/lib/utils";

/**
 * The picture itself, whole (never cropped), a saved one or a new one. Click it to see it full
 * size. `sharp` loads the original instead of the small preview (for a picture shown large).
 */
export function ShotImage({
  shot,
  alt,
  openable,
  sharp = false,
}: {
  shot: DraftShot;
  alt: string;
  openable: boolean;
  sharp?: boolean;
}) {
  const [viewing, setViewing] = useState(false);
  if (shot.saved !== null) {
    return (
      <SavedShot
        path={shot.saved.path}
        alt={alt}
        fit="contain"
        thumb={!sharp}
        openable={openable}
      />
    );
  }
  const image = (
    <img
      src={shot.previewUrl ?? ""}
      alt={alt}
      className="size-full object-contain"
      draggable={false}
    />
  );
  if (!openable) return image;
  return (
    <>
      <button
        type="button"
        onClick={() => setViewing(true)}
        title="View full size"
        className="block size-full cursor-zoom-in"
      >
        {image}
      </button>
      <ImageViewer
        url={shot.previewUrl ?? undefined}
        alt={alt}
        open={viewing}
        onOpenChange={setViewing}
      />
    </>
  );
}

/**
 * One picture in a timeframe card; it fills the tile it is given. Drag it to a new place in the
 * card to reorder, or onto another timeframe's card to copy it there; click it to open it big; ✕
 * takes it off. `wide` makes it span both columns. `number` is its place in the timeframe (1 =
 * first), shown as a small badge so the order is easy to see.
 */
export function ChartThumb({
  shot,
  label,
  onRemove,
  wide,
  sharp,
  number,
}: {
  shot: DraftShot;
  label: string;
  onRemove: () => void;
  wide: boolean;
  sharp: boolean;
  number: number;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: shot.key,
    data: { timeframe: shot.timeframe },
  });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        ...(wide ? { gridColumn: "span 2" } : {}),
      }}
      className={cn(
        "group relative min-h-0 cursor-grab touch-manipulation overflow-hidden rounded-md border bg-black active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
      {...attributes}
      {...listeners}
    >
      <ShotImage shot={shot} alt={`${label} chart`} openable sharp={sharp} />
      <span
        aria-label={`Picture ${number}`}
        className="num pointer-events-none absolute left-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-background/80 px-1 text-[10px] font-semibold text-foreground shadow-sm"
      >
        {number}
      </span>
      <button
        type="button"
        aria-label={`Remove ${label} screenshot`}
        onClick={onRemove}
        className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-background/80 text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}
