import type { ReactNode } from "react";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { cn } from "@/lib/utils";
import type { JournalColor } from "@/types/trading";

/**
 * One routine in the setup form, set apart from the next: its own bordered card with a stripe on
 * the left in the routine's colour, so a long list reads as separate groups, not one blur. The
 * block is the `group/actions` of its own delete button.
 */
export function RoutineBlock({ color, children }: { color: JournalColor; children: ReactNode }) {
  return (
    <div
      className={cn(
        "group/actions relative grid gap-2 overflow-hidden rounded-lg border bg-card/50 p-3 pl-4",
      )}
    >
      <span
        aria-hidden
        className={cn("absolute inset-y-0 left-0 w-1", JOURNAL_COLOR_STYLES[color].dot)}
      />
      {children}
    </div>
  );
}
