import { GalleryHorizontal, LayoutGrid } from "lucide-react";
import { useState } from "react";
import { PictureCarousel } from "@/features/playbook/picture-carousel";
import { ImageLightbox, PlaybookImage } from "@/features/playbook/playbook-image";
import { Button } from "@/components/ui/button";

/**
 * A strategy's (or one step's) pictures in the read view. One picture at a time in a carousel by
 * default; with more than one, a small button above switches to all of them at once, numbered
 * #1, #2, #3 in a grid. Click any picture for the zoom viewer.
 */
export function PictureView({ paths, alt }: { paths: readonly string[]; alt: string }) {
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
                <PlaybookImage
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
          <PictureCarousel paths={paths} alt={alt} />
        </div>
      )}
      <ImageLightbox path={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
