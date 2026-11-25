import { ChevronLeft, ChevronRight, GalleryHorizontal, LayoutGrid } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import { NoticeImage, NoticeLightbox } from "@/features/notices/notice-image";
import { cn } from "@/lib/utils";

/** One picture at a time: arrows on hover, dots under the picture, click it for the zoom viewer. */
function Carousel({
  paths,
  alt,
  onZoom,
}: {
  paths: readonly string[];
  alt: string;
  onZoom: (path: string) => void;
}) {
  const [at, setAt] = useState(0);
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
        onClick={() => onZoom(current)}
        className="block size-full cursor-zoom-in"
      >
        <NoticeImage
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
    </div>
  );
}

/**
 * The pictures of a notice, one of its parts or a wiki concept, in a read view. Identical to the
 * playbook's `PictureView`: one picture at a time in a carousel by default; with more than one, a
 * small button above switches to all of them at once, numbered #1, #2, #3 in a grid. Click any
 * picture for the zoom viewer.
 */
export function NoticeGallery({ paths, alt }: { paths: readonly string[]; alt: string }) {
  const [all, setAll] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  if (paths.length === 0) return null;
  const many = paths.length > 1;
  const showAll = many && all;
  return (
    <div className="grid gap-2">
      {many && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground"
            aria-pressed={all}
            onClick={() => setAll((v) => !v)}
          >
            {showAll ? (
              <>
                <GalleryHorizontal className="size-3.5" /> One at a time
              </>
            ) : (
              <>
                <LayoutGrid className="size-3.5" /> See all {paths.length}
              </>
            )}
          </Button>
        </div>
      )}
      {showAll ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {paths.map((path, i) => (
            <li key={path} className="relative aspect-video overflow-hidden surface-inset">
              <button
                type="button"
                aria-label={`Open ${alt} picture ${i + 1} at full size`}
                title="View full size"
                onClick={() => setZoom(path)}
                className="block size-full cursor-zoom-in"
              >
                <NoticeImage
                  path={path}
                  alt={`${alt} (${i + 1} of ${paths.length})`}
                  className="size-full object-contain"
                />
              </button>
              <span className="num pointer-events-none absolute top-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                #{i + 1}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="aspect-video overflow-hidden surface-inset">
          <Carousel paths={paths} alt={alt} onZoom={setZoom} />
        </div>
      )}
      <NoticeLightbox path={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
