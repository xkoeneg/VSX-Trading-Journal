import { X } from "lucide-react";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { cn } from "@/lib/utils";
import type { JournalColor } from "@/types/trading";

/** A small coloured label (a setup, confluence or mistake). With `onRemove` it gets an ✕ button. */
export function TagChip({
  label,
  color = "none",
  onRemove,
  className,
}: {
  label: string;
  color?: JournalColor | undefined;
  onRemove?: (() => void) | undefined;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        JOURNAL_COLOR_STYLES[color].chip,
        className,
      )}
    >
      {label}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="grid size-4 place-items-center rounded-sm opacity-70 hover:opacity-100"
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}
