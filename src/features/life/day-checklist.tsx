import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** One line of a day's checklist: ticked or missed. When `onToggle` is given it can be corrected. */
export function DayItemRow({
  text,
  done,
  onToggle,
  badge,
}: {
  text: string;
  done: boolean;
  onToggle?: (() => void) | undefined;
  badge?: string | undefined;
}) {
  const content = (
    <>
      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-md border",
          done
            ? "border-profit/30 bg-profit/10 text-profit"
            : "border-loss/30 bg-loss/10 text-loss",
        )}
      >
        {done ? <Check className="size-3.5" /> : <X className="size-3.5" />}
      </span>
      <span className={cn("min-w-0 flex-1 text-sm", !done && "text-muted-foreground")}>{text}</span>
      {badge !== undefined && (
        <span className="num shrink-0 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
          {badge}
        </span>
      )}
    </>
  );
  const row = "flex items-center gap-2.5 rounded-lg px-2 py-1.5";
  return onToggle === undefined ? (
    <div className={row}>{content}</div>
  ) : (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      onClick={onToggle}
      className={cn(row, "w-full text-left transition-colors hover:bg-muted/50")}
    >
      {content}
    </button>
  );
}
