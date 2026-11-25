import { useEffect, useRef } from "react";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { categoryColor } from "@/lib/wiki";
import { cn } from "@/lib/utils";

/**
 * One straight row of category chips, each with its colour dot and count. With many categories the
 * mouse wheel scrolls the row sideways (a native listener: React's onWheel is passive, so it could
 * not stop the page from scrolling).
 */
export function WikiCategoryTabs({
  tabs,
  counts,
  total,
  value,
  onChange,
}: {
  tabs: string[];
  counts: Map<string, number>;
  total: number;
  value: string;
  onChange: (category: string) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollLeft += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div
      ref={strip}
      role="group"
      aria-label="Category"
      className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {["All", ...tabs].map((tab) => {
        const active = value === tab;
        const n = tab === "All" ? total : (counts.get(tab) ?? 0);
        return (
          <button
            key={tab}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
              active
                ? "border-primary/40 bg-primary/15 text-primary"
                : "border-transparent bg-secondary text-muted-foreground hover:text-foreground",
            )}
          >
            {tab !== "All" && (
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full",
                  JOURNAL_COLOR_STYLES[categoryColor(tab)].dot,
                )}
              />
            )}
            {tab}
            <span className="num opacity-60">{n}</span>
          </button>
        );
      })}
    </div>
  );
}
