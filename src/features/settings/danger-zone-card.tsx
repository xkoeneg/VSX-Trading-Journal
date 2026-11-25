import { Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The last card of Data Backup: same anatomy as the backup cards (tile, small caps line, title,
 * one line of text), toned red, with its one button beside the text (under it on a phone). It sits
 * at the very bottom on purpose, far from Export and Import, so it is never hit by mistake.
 */
export function DangerZoneCard({ disabled, onReset }: { disabled: boolean; onReset: () => void }) {
  return (
    <div className="grid gap-3 rounded-xl border border-loss/30 bg-loss/5 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="flex items-start gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-loss/10 text-loss">
          <TriangleAlert className="size-4" />
        </div>
        <div className="grid gap-0.5">
          <span className="text-[10px] font-semibold tracking-widest text-loss uppercase">
            Danger zone
          </span>
          <h4 className="text-sm font-semibold">Reset journal</h4>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Erase every trade, account, rule and note. A backup downloads first.
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        disabled={disabled}
        onClick={onReset}
        className="border-loss/40 text-loss hover:bg-loss/10 hover:text-loss"
      >
        <Trash2 className="size-4" />
        Reset all data
      </Button>
    </div>
  );
}
