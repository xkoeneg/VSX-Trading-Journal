import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical } from "lucide-react";
import { ColorSwatches } from "@/components/common/color-swatches";
import { CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import type { TagOption } from "@/providers/use-journal-options";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { cn } from "@/lib/utils";
import type { JournalColor } from "@/types/trading";

const small = "grid size-7 shrink-0 place-items-center rounded-sm text-muted-foreground";
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * One choice in the pick-list: drag handle, colour dot (tap to change it), name, delete.
 * The handle, colour and delete only show when the matching callback is given.
 */
export function TagOptionRow({
  option,
  selected,
  canDrag,
  onPick,
  onRecolor,
  onRemove,
}: {
  option: TagOption;
  selected: boolean;
  canDrag: boolean;
  onPick: () => void;
  onRecolor?: ((color: JournalColor) => void) | undefined;
  onRemove?: (() => void) | undefined;
}) {
  const sortable = useSortable({ id: option.value, disabled: !canDrag });
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = sortable;

  return (
    <CommandItem
      ref={setNodeRef}
      value={option.value}
      onSelect={onPick}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group/actions gap-1.5 pl-1",
        isDragging && "relative z-10 bg-accent shadow-md",
      )}
    >
      <button
        type="button"
        aria-label={`Drag ${option.value} to reorder`}
        disabled={!canDrag}
        onClick={stop}
        className={cn(small, "cursor-grab touch-none active:cursor-grabbing disabled:opacity-30")}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      {onRecolor ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Colour of ${option.value}`}
              onClick={stop}
              className={cn(small, "hover:bg-muted")}
            >
              <span
                className={cn("size-3.5 rounded-full", JOURNAL_COLOR_STYLES[option.color].dot)}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-2" onClick={stop}>
            <ColorSwatches value={option.color} onChange={onRecolor} />
          </PopoverContent>
        </Popover>
      ) : null}
      <span className="flex-1 truncate">{option.value}</span>
      <Check className={cn("size-4 shrink-0", selected ? "opacity-100" : "opacity-0")} />
      {onRemove && (
        // The click must not also pick the option, so the delete is wrapped to stop it.
        <span onClick={stop}>
          <RowActions>
            <DeleteAction label={`Delete ${option.value}`} onClick={onRemove} />
          </RowActions>
        </span>
      )}
    </CommandItem>
  );
}
