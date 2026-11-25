import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { ImageLightbox, PlaybookImage } from "@/features/playbook/playbook-image";
import { cn } from "@/lib/utils";

/**
 * The pictures of a strategy (or of one step), one at a time, built like the trade preview's
 * `ShotCarousel`: arrows on hover, dots under the picture, click it to open the zoom viewer. The
 * parent sets the size of the area (e.g. `aspect-video`).
 */
export function PictureCarousel({ paths, alt }: { paths: readonly string[]; alt: string }) {
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const index = Math.min(at, paths.length - 1);
  const current = paths[index];
  if (current === undefined) return null;
  const many = paths.length > 1;
  const go = (step: number) => (e: MouseEvent) => {
    e.stopPropagation();
    setAt((index + step + paths.length) % paths.length);
  };
  const arrow =
    "absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100 hover:bg-black/80 focus-visible:opacity-100 max-sm:opacity-100";
  return (
    <div className="group relative size-full select-none [&_img]:pointer-events-none">
      <button
        type="button"
        aria-label="Open the picture at full size"
        title="View full size"
        onClick={() => setZoom(current)}
        className="block size-full cursor-zoom-in"
      >
        <PlaybookImage
          key={current}
          path={current}
          alt={many ? `${alt} (${index + 1} of ${paths.length})` : alt}
          className="size-full object-contain"
        />
      </button>
      {many && (
        <>
          <button
            type="button"
            aria-label="Previous picture"
            className={cn(arrow, "left-2")}
            onClick={go(-1)}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next picture"
            className={cn(arrow, "right-2")}
            onClick={go(1)}
          >
            <ChevronRight className="size-4" />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
            {paths.map((path, i) => (
              <span
                key={path}
                className={cn(
                  "h-1 rounded-full bg-white/50 transition-all",
                  i === index ? "w-4 bg-white" : "w-1",
                )}
              />
            ))}
          </div>
        </>
      )}
      <ImageLightbox path={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
