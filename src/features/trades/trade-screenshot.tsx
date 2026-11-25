import { ImageIcon } from "lucide-react";
import { useState } from "react";
import { ImageViewer } from "@/features/trades/image-viewer";
import { useScreenshotUrl } from "@/features/trades/use-screenshot-url";
import { cn } from "@/lib/utils";

function Placeholder({ label, compact }: { label: string; compact: boolean }) {
  return (
    <span className="grid justify-items-center gap-1 text-muted-foreground">
      <ImageIcon className="size-6" />
      <span className={compact ? "text-[10px]" : "text-xs"}>{label}</span>
    </span>
  );
}

/**
 * The picture of a trade, filling its parent (the parent sets the size, e.g. `aspect-video`).
 * `path` is a screenshot's storage path: null shows "No screenshot". `openable` makes the picture a
 * button that opens it in a viewer inside the app (click the picture there to switch between
 * "fit the screen" and "actual size"). `thumb` loads the small preview instead (cards).
 */
export function TradeScreenshot({
  path,
  alt,
  fit = "cover",
  compact = false,
  openable = false,
  thumb = false,
}: {
  path: string | null;
  alt: string;
  fit?: "cover" | "contain";
  /** Smaller placeholder text (cards). */
  compact?: boolean;
  openable?: boolean;
  thumb?: boolean;
}) {
  const { url, failed } = useScreenshotUrl(path, thumb ? "thumb" : "full");
  const [viewing, setViewing] = useState(false);
  // The viewer always shows the original, even when the card only loaded the small preview.
  const full = useScreenshotUrl(viewing ? path : null, "full");

  if (path === null) return <Placeholder label="No screenshot" compact={compact} />;
  if (failed) return <Placeholder label="Couldn't load the picture" compact={compact} />;
  if (url === undefined) return <div aria-hidden className="size-full animate-pulse bg-muted" />;

  const image = (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("size-full", fit === "cover" ? "object-cover" : "object-contain")}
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
      <ImageViewer url={full.url ?? url} alt={alt} open={viewing} onOpenChange={setViewing} />
    </>
  );
}
