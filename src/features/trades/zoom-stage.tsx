import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { usePanZoom } from "@/features/trades/use-pan-zoom";
import { cn } from "@/lib/utils";

const tool =
  "grid size-8 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white";

/**
 * A picture you can zoom (scroll wheel toward the mouse, buttons, double-click, pinch) and move by
 * dragging. At 100% it fits the window.
 */
export function ZoomStage({ url, alt }: { url: string; alt: string }) {
  const { stage, view, handlers, zoomIn, zoomOut, reset } = usePanZoom();
  const zoomed = view.scale > 1;
  // The window takes the picture's own shape, so there are no empty bands beside or above it.
  const [shape, setShape] = useState(16 / 9);
  return (
    <div
      ref={stage}
      {...handlers}
      style={{ aspectRatio: shape, width: `min(94vw, ${(shape * 88).toFixed(3)}dvh)` }}
      className={cn(
        "relative touch-none select-none overflow-hidden bg-black",
        zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in",
      )}
    >
      <div
        className="size-full origin-top-left"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
      >
        <img
          src={url}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            if (w > 0 && h > 0) setShape(w / h);
          }}
          className="size-full object-contain"
        />
      </div>
      <div
        className="absolute bottom-3 right-3 flex items-center gap-0.5 rounded-full border border-white/10 bg-black/60 px-1.5 py-1 text-white shadow-lg backdrop-blur-md"
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <button type="button" aria-label="Zoom out" onClick={zoomOut} className={tool}>
          <ZoomOut className="size-4" />
        </button>
        <span className="num w-12 text-center text-xs text-white/70">
          {Math.round(view.scale * 100)}%
        </span>
        <button type="button" aria-label="Zoom in" onClick={zoomIn} className={tool}>
          <ZoomIn className="size-4" />
        </button>
        <button type="button" aria-label="Fit to window" onClick={reset} className={tool}>
          <Maximize className="size-4" />
        </button>
      </div>
    </div>
  );
}
