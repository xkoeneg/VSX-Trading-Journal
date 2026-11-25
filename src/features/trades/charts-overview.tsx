import { ViewerShell } from "@/components/common/viewer-shell";
import { TradeScreenshot } from "@/features/trades/trade-screenshot";
import { shotLayout } from "@/lib/shot-layout";
import { TIMEFRAME_LABELS, type TradeScreenshot as Shot } from "@/types/trading";

/**
 * Every chart of a trade at once on a dark board that hugs the pictures: no empty black bands. It
 * is as wide as the screen allows while every picture keeps its 16:9 shape, so one picture makes a
 * big board and four make a 2×2 one. (On a phone they stack and scroll.) Click one to zoom in.
 */
export function ChartsOverview({
  shots,
  symbol,
  open,
  onOpenChange,
}: {
  shots: Shot[];
  symbol: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { cols, rows } = shotLayout(shots.length);
  // Widest board that still fits the screen's height once its rows of 16:9 cells are stacked.
  const width = `min(96vw, calc(88dvh * ${cols} / ${rows} * 16 / 9))`;
  return (
    <ViewerShell
      open={open}
      onOpenChange={onOpenChange}
      title={`${symbol} charts`}
      description="All the charts of this trade. Click one to zoom in."
      style={{ "--board": width } as React.CSSProperties}
      className="max-h-[94dvh] w-[96vw] max-w-none overflow-y-auto p-2 md:w-(--board)"
    >
      <div
        style={{ "--cols": `repeat(${cols}, minmax(0, 1fr))` } as React.CSSProperties}
        className="grid grid-cols-1 gap-2 md:[grid-template-columns:var(--cols)]"
      >
        {shots.map((s) => (
          <figure key={s.id} className="relative aspect-video overflow-hidden rounded-lg">
            <TradeScreenshot
              path={s.path}
              alt={`${symbol} ${TIMEFRAME_LABELS[s.timeframe]} chart`}
              fit="contain"
              openable
            />
            <figcaption className="pointer-events-none absolute top-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-medium text-white">
              {TIMEFRAME_LABELS[s.timeframe]}
            </figcaption>
          </figure>
        ))}
      </div>
    </ViewerShell>
  );
}
