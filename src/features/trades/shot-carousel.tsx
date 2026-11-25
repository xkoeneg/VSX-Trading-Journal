import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { TradeScreenshot } from "@/features/trades/trade-screenshot";
import { cn } from "@/lib/utils";
import type { TradeScreenshot as Shot } from "@/types/trading";

/**
 * The pictures of one timeframe, one at a time: arrows (shown on hover) and dots move between them.
 * Click the picture to open it big. The parent sets the size of the area; `small` shrinks the arrows.
 */
export function ShotCarousel({
  shots,
  alt,
  thumb = false,
  small = false,
}: {
  shots: Shot[];
  alt: string;
  thumb?: boolean;
  small?: boolean;
}) {
  const [at, setAt] = useState(0);
  const index = Math.min(at, shots.length - 1);
  const current = shots[index];
  if (current === undefined) return null;
  const many = shots.length > 1;
  const go = (step: number) => (e: MouseEvent) => {
    e.stopPropagation();
    setAt((index + step + shots.length) % shots.length);
  };
  const arrow = cn(
    "absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white opacity-0 transition hover:bg-black/80 group-hover:opacity-100 focus-visible:opacity-100",
    small ? "size-6" : "size-8",
  );
  return (
    <div className="group relative size-full select-none [&_img]:pointer-events-none">
      <TradeScreenshot
        key={current.id}
        path={current.path}
        alt={many ? `${alt} (${index + 1} of ${shots.length})` : alt}
        fit="contain"
        thumb={thumb}
        openable
      />
      {many && (
        <>
          <button
            type="button"
            aria-label="Previous picture"
            className={cn(arrow, "left-2")}
            onClick={go(-1)}
          >
            <ChevronLeft className={small ? "size-3.5" : "size-4"} />
          </button>
          <button
            type="button"
            aria-label="Next picture"
            className={cn(arrow, "right-2")}
            onClick={go(1)}
          >
            <ChevronRight className={small ? "size-3.5" : "size-4"} />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
            {shots.map((s, i) => (
              <span
                key={s.id}
                className={cn(
                  "h-1 rounded-full bg-white/50 transition-all",
                  i === index ? "w-4 bg-white" : "w-1",
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
