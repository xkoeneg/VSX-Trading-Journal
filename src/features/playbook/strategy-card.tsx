import { GripVertical, ImageIcon } from "lucide-react";
import type { DragEvent } from "react";
import { CARD_HOVER } from "@/components/common/card-hover";
import { PlaybookImage } from "@/features/playbook/playbook-image";
import { cn } from "@/lib/utils";
import type { PlaybookStrategy } from "@/types/playbook";

type DragProps = {
  draggable: true;
  onDragStart: (e: DragEvent) => void;
  onDragOver: (e: DragEvent) => void;
  onDragEnter: () => void;
  onDrop: (e: DragEvent) => void;
  onDragEnd: () => void;
};

/**
 * A strategy in the carousel: its cover (the first example picture), its name and how much is in it.
 * Click to read it; drag it onto another to change the order.
 */
export function StrategyCard({
  strategy,
  dragging,
  over,
  dragProps,
  onOpen,
}: {
  strategy: PlaybookStrategy;
  dragging: boolean;
  over: boolean;
  dragProps: DragProps;
  onOpen: () => void;
}) {
  const cover = strategy.images[0];
  const steps = strategy.steps.length;
  return (
    <button
      type="button"
      {...dragProps}
      onClick={onOpen}
      className={cn(
        "group surface-inset w-[78%] shrink-0 snap-start overflow-hidden text-left sm:w-[calc((100%-1rem)/2)] xl:w-[calc((100%-2rem)/3)]",
        CARD_HOVER,
        "focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none",
        dragging && "opacity-40",
        over && !dragging && "border-primary",
      )}
    >
      <div className="relative aspect-video overflow-hidden bg-muted/40">
        {cover === undefined ? (
          <div className="grid size-full place-items-center bg-muted/50 text-muted-foreground">
            <span className="grid justify-items-center gap-1">
              <ImageIcon className="size-6" />
              <span className="text-[10px]">No screenshot</span>
            </span>
          </div>
        ) : (
          <PlaybookImage path={cover} alt="" className="size-full" />
        )}
        <span
          aria-hidden
          className="absolute top-2 right-2 grid size-6 place-items-center rounded-md bg-background/70 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 pointer-coarse:hidden"
        >
          <GripVertical className="size-4" />
        </span>
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-semibold">{strategy.title}</p>
        <p className="num text-xs text-muted-foreground">
          {steps} {steps === 1 ? "step" : "steps"} · {strategy.images.length}{" "}
          {strategy.images.length === 1 ? "picture" : "pictures"}
        </p>
      </div>
    </button>
  );
}
