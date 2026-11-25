import { useState, type DragEvent } from "react";

/**
 * Drag and drop reordering for a row of items (mouse only; touch screens use the arrow buttons).
 * Spread `itemProps(id)` on every item; `onMove(fromId, toId)` is called when one is dropped on
 * another. `dragId` / `overId` are for styling the dragged item and the one under it. Files dragged
 * in from outside are ignored (nothing of ours is being dragged then).
 */
export function useDragReorder(onMove: (fromId: string, toId: string) => void) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const end = () => {
    setDragId(null);
    setOverId(null);
  };
  const itemProps = (id: string) => ({
    draggable: true as const,
    onDragStart: (e: DragEvent) => {
      setDragId(id);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", id);
    },
    onDragOver: (e: DragEvent) => {
      if (dragId === null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    },
    onDragEnter: () => {
      if (dragId !== null) setOverId(id);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      if (dragId !== null && dragId !== id) onMove(dragId, id);
      end();
    },
    onDragEnd: end,
  });
  return { dragId, overId, itemProps };
}
