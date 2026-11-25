import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Metrics {
  /** Visible part of the row, 0–1 (1 = everything fits). */
  size: number;
  /** Where the visible part starts, 0–1. */
  start: number;
}

const FITS: Metrics = { size: 1, start: 0 };

/**
 * A row that scrolls sideways: swipe, wheel, the arrows (only when there is more to see) or a slim
 * custom bar underneath that can be dragged or clicked. The browser's own scrollbar is hidden.
 */
export function ScrollRow({ children }: { children: ReactNode }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; scroll: number } | null>(null);
  const [m, setM] = useState<Metrics>(FITS);

  const measure = useCallback(() => {
    const el = rowRef.current;
    if (el === null) return;
    const size = el.scrollWidth <= el.clientWidth ? 1 : el.clientWidth / el.scrollWidth;
    const start = el.scrollLeft / Math.max(el.scrollWidth, 1);
    setM((old) =>
      Math.abs(old.size - size) < 0.001 && Math.abs(old.start - start) < 0.001
        ? old
        : { size, start },
    );
  }, []);

  useEffect(() => {
    measure();
    const el = rowRef.current;
    if (el === null || typeof ResizeObserver === "undefined") return;
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [measure, children]);

  const page = (dir: 1 | -1) =>
    rowRef.current?.scrollBy({ left: dir * rowRef.current.clientWidth * 0.8, behavior: "smooth" });

  const onThumbDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, scroll: rowRef.current?.scrollLeft ?? 0 };
  };
  const onThumbMove = (e: PointerEvent<HTMLDivElement>) => {
    const row = rowRef.current;
    const track = trackRef.current;
    if (drag.current === null || row === null || track === null) return;
    const ratio = row.scrollWidth / Math.max(track.clientWidth, 1);
    row.scrollLeft = drag.current.scroll + (e.clientX - drag.current.x) * ratio;
  };
  const onTrackDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const row = rowRef.current;
    const track = trackRef.current;
    if (row === null || track === null) return;
    const at = (e.clientX - track.getBoundingClientRect().left) / Math.max(track.clientWidth, 1);
    row.scrollTo({ left: (at - m.size / 2) * row.scrollWidth, behavior: "smooth" });
  };

  const scrolls = m.size < 1;
  const arrow =
    "absolute top-[calc(50%-0.5rem)] z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full border bg-background/90 shadow-md transition hover:bg-accent";

  return (
    <div className="relative select-none">
      <div
        ref={rowRef}
        onScroll={measure}
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {scrolls && m.start > 0.001 && (
        <button
          type="button"
          aria-label="Scroll left"
          className={cn(arrow, "left-1")}
          onClick={() => page(-1)}
        >
          <ChevronLeft className="size-4" />
        </button>
      )}
      {scrolls && m.start + m.size < 0.999 && (
        <button
          type="button"
          aria-label="Scroll right"
          className={cn(arrow, "right-1")}
          onClick={() => page(1)}
        >
          <ChevronRight className="size-4" />
        </button>
      )}
      {scrolls && (
        <div
          ref={trackRef}
          onPointerDown={onTrackDown}
          className="group mt-1.5 flex h-3 cursor-pointer items-center"
        >
          <div className="relative h-1 w-full rounded-full bg-muted transition-[height] group-hover:h-1.5">
            <div
              onPointerDown={onThumbDown}
              onPointerMove={onThumbMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              className="absolute inset-y-0 cursor-grab touch-none rounded-full bg-primary/50 transition-colors group-hover:bg-primary active:cursor-grabbing"
              style={{ left: `${m.start * 100}%`, width: `${m.size * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
