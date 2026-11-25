import { Check, Star, X } from "lucide-react";
import type { SelectOption } from "@/components/common/creatable-select";
import { CommandItem } from "@/components/ui/command";
import { cn } from "@/lib/utils";

const iconButton =
  "grid size-6 shrink-0 place-items-center rounded-sm text-muted-foreground hover:text-foreground";

/** One row of a CreatableSelect: tick, value, hint, and the optional star / remove buttons. */
export function CreatableSelectItem({
  option,
  selected,
  isDefault,
  onPick,
  onRemove,
  onSetDefault,
}: {
  option: SelectOption;
  selected: boolean;
  isDefault: boolean;
  onPick: () => void;
  onRemove?: ((value: string) => void) | undefined;
  onSetDefault?: ((value: string) => void) | undefined;
}) {
  const { value, hint } = option;
  return (
    <CommandItem value={value} keywords={hint ? [hint] : []} onSelect={onPick}>
      <Check className={cn("size-4 shrink-0", selected ? "opacity-100" : "opacity-0")} />
      <span className="truncate">{value}</span>
      {hint && <span className="flex-1 truncate text-xs text-muted-foreground">{hint}</span>}
      {!hint && <span className="flex-1" />}
      {onSetDefault && (
        <button
          type="button"
          aria-label={isDefault ? `${value} is the default` : `Make ${value} the default`}
          onClick={(e) => {
            e.stopPropagation();
            onSetDefault(value);
          }}
          className={iconButton}
        >
          <Star className={cn("size-3.5", isDefault && "fill-current text-foreground")} />
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${value} from the list`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(value);
          }}
          className={iconButton}
        >
          <X className="size-3.5" />
        </button>
      )}
    </CommandItem>
  );
}
