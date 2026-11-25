import { ViewerShell } from "@/components/common/viewer-shell";
import { ZoomStage } from "@/features/trades/zoom-stage";

/**
 * A picture shown big in a dialog, zoomable: scroll to zoom toward the mouse, drag to move,
 * double-click to zoom in or back. `url` is undefined while the full picture is still loading.
 */
export function ImageViewer({
  url,
  alt,
  open,
  onOpenChange,
}: {
  url: string | undefined;
  alt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ViewerShell
      open={open}
      onOpenChange={onOpenChange}
      title={alt}
      description="Scroll to zoom toward the mouse, drag to move the picture, double-click to zoom in or back."
      className="w-auto max-w-none"
    >
      {url === undefined ? (
        <div aria-hidden className="aspect-video w-[70vw] animate-pulse bg-muted" />
      ) : (
        <ZoomStage url={url} alt={alt} />
      )}
    </ViewerShell>
  );
}
