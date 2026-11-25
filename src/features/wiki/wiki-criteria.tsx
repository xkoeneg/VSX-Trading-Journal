import { Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The entry criteria as a live checklist: tick them off while you check a setup. Ticks are only
 * for the moment (nothing is saved), and "Reset" clears them. All ticked turns the bar green.
 */
export function WikiCriteria({
  rules,
  checked,
  onToggle,
  onReset,
}: {
  rules: string[];
  checked: number[];
  onToggle: (index: number) => void;
  onReset: () => void;
}) {
  if (rules.length === 0) {
    return <p className="text-sm text-muted-foreground italic">No entry criteria yet.</p>;
  }
  const done = rules.filter((_, i) => checked.includes(i)).length;
  const all = done === rules.length;
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-[width]",
              all ? "bg-profit" : "bg-primary",
            )}
            style={{ width: `${(done / rules.length) * 100}%` }}
          />
        </div>
        <span className={cn("num text-xs", all ? "text-profit" : "text-muted-foreground")}>
          {all ? "All met" : `${done} / ${rules.length}`}
        </span>
        {done > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3" />
            Reset
          </button>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-2">
        {rules.map((rule, i) => {
          const on = checked.includes(i);
          return (
            <li key={i}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => onToggle(i)}
                className="surface-inset flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:border-primary/40"
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 grid size-4 shrink-0 place-items-center rounded border transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40",
                  )}
                >
                  {on && <Check className="size-3" />}
                </span>
                <span className={cn("text-sm leading-relaxed", on && "text-muted-foreground")}>
                  {rule}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
