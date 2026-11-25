import { ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ImageViewer } from "@/features/trades/image-viewer";
import { viewerShotUrl } from "@/lib/supabase/share-queries";
import { thumbPath } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils";

type Link = { key: string; url: string | null };

function Placeholder({ label, compact }: { label: string; compact: boolean }) {
  return (
    <span className="absolute inset-0 grid place-content-center justify-items-center gap-1 text-muted-foreground">
      <ImageIcon className="size-6" />
      <span className={compact ? "text-[10px]" : "text-xs"}>{label}</span>
    </span>
  );
}

/**
 * A trade's Execution/Result picture for a viewer, filling its parent (the parent is `relative` and
 * sets the size, e.g. `aspect-video`). `path` null shows "No screenshot", like the journal's cards.
 * The picture is a private file, so it is shown through a short-lived link the database allows only
 * while sharing is on. `thumb` loads the small preview (cards) and falls back to the original;
 * `openable` makes it a button that opens the zoom viewer. Read-only.
 */
export function ViewerShotImage({
  path,
  alt,
  fit = "contain",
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
  // The link that was asked for, with the file it belongs to (a new trade shows the pulse again).
  const [link, setLink] = useState<Link | null>(null);
  const [viewing, setViewing] = useState(false);
  // A trade whose small preview is missing falls back to the original.
  const [noThumbFor, setNoThumbFor] = useState<string | null>(null);

  const wanted = path === null ? null : thumb && noThumbFor !== path ? thumbPath(path) : path;

  useEffect(() => {
    if (wanted === null) return;
    let cancelled = false;
    viewerShotUrl(wanted)
      .then((url) => !cancelled && setLink({ key: wanted, url }))
      .catch(() => !cancelled && setLink({ key: wanted, url: null }));
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  if (path === null || wanted === null)
    return <Placeholder label="No screenshot" compact={compact} />;
  const url = link !== null && link.key === wanted ? link.url : undefined;
  if (url === undefined)
    return <div aria-hidden className="absolute inset-0 animate-pulse bg-muted" />;
  if (url === null) {
    if (thumb && wanted !== path) {
      setNoThumbFor(path);
      return <div aria-hidden className="absolute inset-0 animate-pulse bg-muted" />;
    }
    return <Placeholder label="Couldn’t load the picture" compact={compact} />;
  }

  const image = (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={cn(
        "absolute inset-0 size-full",
        fit === "cover" ? "object-cover" : "object-contain",
      )}
      onError={() => thumb && wanted !== path && setNoThumbFor(path)}
    />
  );
  if (!openable) return image;

  return (
    <>
      <button
        type="button"
        onClick={() => setViewing(true)}
        title="View full size"
        className="absolute inset-0 block cursor-zoom-in"
      >
        {image}
      </button>
      <ImageViewer url={url} alt={alt} open={viewing} onOpenChange={setViewing} />
    </>
  );
}

/** The picture box of the viewer's trade preview: 16:9, click to open it big. */
export function ViewerShot({ path, alt }: { path: string; alt: string }) {
  return (
    <div className="surface-inset relative aspect-video overflow-hidden">
      <ViewerShotImage path={path} alt={alt} openable />
    </div>
  );
}
