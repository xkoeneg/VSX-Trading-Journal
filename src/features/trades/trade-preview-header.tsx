import { AppWindow, Maximize2, Pencil, PanelRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PreviewMode } from "@/features/trades/use-preview-mode";

const iconBtn = "size-8 text-muted-foreground hover:text-foreground";

/**
 * The buttons in a trade preview's header (all charts, centre / side panel, edit, delete). They go
 * in the `actions` of the shared modal header, left of its ✕.
 */
export function PreviewActions({
  mode,
  onMode,
  onExpand,
  onEdit,
  onDelete,
}: {
  mode: PreviewMode;
  onMode: (mode: PreviewMode) => void;
  /** Opens the board of all charts; null when the trade has none. */
  onExpand: (() => void) | null;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const toggle =
    mode === "center"
      ? { next: "side" as const, label: "Open as side panel", Icon: PanelRight }
      : {
          next: "center" as const,
          label: "Open in the center",
          Icon: AppWindow,
        };
  return (
    <>
      {onExpand !== null && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={iconBtn}
          aria-label="See all charts"
          title="See all charts"
          onClick={onExpand}
        >
          <Maximize2 className="size-4" />
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={`${iconBtn} hidden sm:inline-flex`}
        aria-label={toggle.label}
        title={toggle.label}
        onClick={() => onMode(toggle.next)}
      >
        <toggle.Icon className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={iconBtn}
        aria-label="Edit trade"
        title="Edit"
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={`${iconBtn} hover:text-loss`}
        aria-label="Delete trade"
        title="Delete"
        onClick={onDelete}
      >
        <Trash2 className="size-4" />
      </Button>
    </>
  );
}
