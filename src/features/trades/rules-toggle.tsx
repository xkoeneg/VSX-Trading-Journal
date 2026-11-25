import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RulesStatus } from "@/types/trading";

const CHOICES = [
  {
    value: "followed",
    label: "Followed",
    icon: Check,
    active: "border-profit/50 bg-profit/15 text-profit",
  },
  { value: "broken", label: "Broken", icon: X, active: "border-loss/50 bg-loss/15 text-loss" },
] as const;

/**
 * The choice inside the "Rules adherence" section: Followed or Broken, or neither while the trade isn't reviewed yet (click the
 * chosen one again to clear it). Posted with the form as `rules` ("" = not reviewed).
 */
export function RulesToggle({
  value,
  onChange,
}: {
  value: RulesStatus | null;
  onChange: (value: RulesStatus | null) => void;
}) {
  return (
    <div className="grid gap-2">
      <input type="hidden" name="rules" value={value ?? ""} />
      <div className="grid grid-cols-2 gap-2">
        {CHOICES.map(({ value: choice, label, icon: Icon, active }) => (
          <button
            key={choice}
            type="button"
            aria-pressed={value === choice}
            onClick={() => onChange(value === choice ? null : choice)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg border bg-background/40 px-3 py-2 text-sm transition-colors",
              value === choice ? active : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Optional: leave it unselected if you haven't reviewed the trade yet.
      </p>
    </div>
  );
}
