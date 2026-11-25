import { rectSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { ChartThumb } from "@/features/trades/chart-thumb";
import type { DraftShot } from "@/lib/draft-shots";
import { areaAspect, shotLayout } from "@/lib/shot-layout";

/**
 * The pictures of one timeframe, dividing a picture area that stays the same size: one picture
 * fills it, two share it, and so on, so every card looks alike whatever it holds.
 */
export function ShotGrid({
  shots,
  label,
  onRemove,
}: {
  shots: DraftShot[];
  label: string;
  onRemove: (key: string) => void;
}) {
  const { cols, rows, hero } = shotLayout(shots.length);
  return (
    <SortableContext items={shots.map((s) => s.key)} strategy={rectSortingStrategy}>
      <div
        className="grid w-full gap-1.5"
        style={{
          aspectRatio: areaAspect(rows),
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {shots.map((s, i) => (
          <ChartThumb
            key={s.key}
            shot={s}
            label={label}
            number={i + 1}
            wide={hero && i === 0}
            sharp={shots.length === 1}
            onRemove={() => onRemove(s.key)}
          />
        ))}
      </div>
    </SortableContext>
  );
}
