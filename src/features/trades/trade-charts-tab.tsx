import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useState } from "react";
import { ShotImage } from "@/features/trades/chart-thumb";
import { TimeframeCard } from "@/features/trades/timeframe-card";
import type { ScreenshotDraft } from "@/features/trades/use-screenshot-draft";
import { TIMEFRAME_LABELS, TRADE_TIMEFRAMES, type TradeTimeframe } from "@/types/trading";

/** The timeframe a dragged-over thing belongs to (set as `data` on the cards and pictures). */
const timeframeOf = (data: { current: unknown } | null | undefined): TradeTimeframe | undefined => {
  const value = data?.current;
  return typeof value === "object" && value !== null
    ? ((value as Record<string, unknown>)["timeframe"] as TradeTimeframe | undefined)
    : undefined;
};

/**
 * Tab 3: chart screenshots, as many as you like for each timeframe, with a note per timeframe.
 * Drag a picture inside its card to reorder; drag it onto another timeframe's card to copy it there.
 */
export function TradeChartsTab({ draft }: { draft: ScreenshotDraft }) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overTf, setOverTf] = useState<TradeTimeframe | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );
  const dragging = draft.items.find((s) => s.key === dragKey) ?? null;
  const copyTo =
    dragging !== null && overTf !== null && overTf !== dragging.timeframe ? overTf : null;

  function onDragEnd({ active, over }: DragEndEvent) {
    const target = timeframeOf(over?.data);
    setDragKey(null);
    setOverTf(null);
    if (!over || target === undefined) return;
    const shot = draft.items.find((s) => s.key === active.id);
    if (!shot) return;
    const overShot = draft.items.find((s) => s.key === over.id);
    if (target === shot.timeframe) {
      if (overShot && overShot.key !== shot.key) draft.reorder(shot.key, overShot.key);
    } else {
      void draft.copy(shot.key, target, overShot?.key ?? null);
    }
  }

  return (
    <div className="grid gap-3">
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={({ active }: DragStartEvent) => setDragKey(String(active.id))}
        onDragOver={({ over }: DragOverEvent) => setOverTf(timeframeOf(over?.data) ?? null)}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setDragKey(null);
          setOverTf(null);
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {TRADE_TIMEFRAMES.map((tf) => (
            <TimeframeCard key={tf} timeframe={tf} draft={draft} copyHere={copyTo === tf} />
          ))}
        </div>
        <DragOverlay>
          {dragging && (
            <div className="aspect-video w-32 overflow-hidden rounded-md border bg-muted shadow-lg">
              <ShotImage
                shot={dragging}
                alt={`${TIMEFRAME_LABELS[dragging.timeframe]} chart`}
                openable={false}
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
