import { Check } from "lucide-react";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { cn } from "@/lib/utils";
import { JOURNAL_COLORS, type JournalColor } from "@/types/trading";

/** A row of colour dots to pick one from. */
export function ColorSwatches({
  value,
  onChange,
}: {
  value: JournalColor;
  onChange: (color: JournalColor) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-2">
      {JOURNAL_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={JOURNAL_COLOR_STYLES[color].label}
          onClick={() => onChange(color)}
          className={cn(
            "grid size-6 place-items-center rounded-full text-background transition-transform hover:scale-110",
            JOURNAL_COLOR_STYLES[color].dot,
          )}
        >
          {value === color && <Check className="size-3.5" />}
        </button>
      ))}
    </div>
  );
}
