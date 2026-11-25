import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TagOptionRow } from "@/components/common/tag-option-row";
import type { TagOption } from "@/providers/use-journal-options";
import type { JournalColor } from "@/types/trading";

/** The rows of a pick-list; with `onReorder` they can be dragged (by the handle, or keys) into a new order. */
export function TagOptionList({
  options,
  values,
  canDrag,
  onPick,
  onReorder,
  onRecolor,
  onRemove,
}: {
  options: TagOption[];
  values: string[];
  /** False while searching: the list is then in match order, not the saved order. */
  canDrag: boolean;
  onPick: (value: string) => void;
  onReorder?: ((values: string[]) => void) | undefined;
  onRecolor?: ((value: string, color: JournalColor) => void) | undefined;
  onRemove?: ((value: string) => void) | undefined;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = options.map((o) => o.value);

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!onReorder || !over || active.id === over.id) return;
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {options.map((o) => (
          <TagOptionRow
            key={o.value}
            option={o}
            selected={values.includes(o.value)}
            canDrag={canDrag && onReorder !== undefined}
            onPick={() => onPick(o.value)}
            onRecolor={onRecolor && ((color) => onRecolor(o.value, color))}
            onRemove={onRemove && (() => onRemove(o.value))}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
}
