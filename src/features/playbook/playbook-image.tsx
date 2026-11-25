import { ImageViewer } from "@/features/trades/image-viewer";
import { usePlaybookImageUrl } from "@/features/playbook/use-playbook-image-url";
import { cn } from "@/lib/utils";

/** A strategy picture from the private bucket. */
export function PlaybookImage({
  path,
  alt,
  className,
}: {
  path: string;
  alt: string;
  className?: string | undefined;
}) {
  const url = usePlaybookImageUrl(path);
  if (url === undefined) {
    return (
      <span
        aria-hidden
        className={cn("block animate-pulse bg-muted motion-reduce:animate-none", className)}
      />
    );
  }
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      draggable={false}
      className={cn("object-cover", className)}
    />
  );
}

/**
 * A strategy picture at full size, in the same zoom viewer the trade's charts use (scroll to zoom,
 * drag to move, double-click to zoom in or back). Pass null to keep it closed.
 */
export function ImageLightbox({ path, onClose }: { path: string | null; onClose: () => void }) {
  const url = usePlaybookImageUrl(path);
  return (
    <ImageViewer
      url={url}
      alt="Picture"
      open={path !== null}
      onOpenChange={(open) => !open && onClose()}
    />
  );
}
