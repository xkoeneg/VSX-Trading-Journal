import { ScrollRow } from "@/features/trades/scroll-row";
import { ShotCarousel } from "@/features/trades/shot-carousel";
import { TradeScreenshot } from "@/features/trades/trade-screenshot";
import { filledChartNotes } from "@/lib/chart-notes";
import type { ShotGroup } from "@/lib/shot-groups";
import { cn } from "@/lib/utils";
import { TIMEFRAME_LABELS, type Trade } from "@/types/trading";

/**
 * The main chart on top: the Execution/Result pictures (or the first timeframe that has any), with
 * its note. `fill` lets it grow into the free height of its column (the Review dialog, where both
 * panes must end on the same line) instead of keeping a 16:9 shape.
 */
export function HeroChart({
  trade,
  group,
  fill = false,
}: {
  trade: Trade;
  group: ShotGroup | undefined;
  fill?: boolean | undefined;
}) {
  const area = fill ? "relative min-h-40 flex-1" : "aspect-video";
  if (group === undefined) {
    return (
      <div
        className={cn(
          "surface-inset grid place-items-center overflow-hidden",
          fill ? "min-h-40 flex-1" : "aspect-video",
        )}
      >
        <TradeScreenshot path={null} alt={`${trade.symbol} chart`} />
      </div>
    );
  }
  const label = TIMEFRAME_LABELS[group.timeframe];
  const note = filledChartNotes(trade.chartNotes).find((n) => n.timeframe === group.timeframe);
  return (
    <div className={cn("surface-inset overflow-hidden", fill && "flex flex-1 flex-col")}>
      <div className={area}>
        <div className={cn(fill ? "absolute inset-0" : "size-full")}>
          <ShotCarousel shots={group.shots} alt={`${trade.symbol} ${label} chart`} />
        </div>
      </div>
      {note !== undefined && (
        <div className="border-t p-3 text-sm">
          <p className="text-xs text-muted-foreground">
            {group.timeframe === "result" ? "Execution" : label} notes
          </p>
          <p className="mt-0.5 whitespace-pre-wrap">{note.note}</p>
        </div>
      )}
    </div>
  );
}

/** A sideways-scrolling row with one card per other timeframe, each flipping through its own pictures. Notes of timeframes without a picture follow. */
export function TimeframeCharts({
  trade,
  groups,
  looseNotes,
}: {
  trade: Trade;
  groups: ShotGroup[];
  looseNotes: { timeframe: string; label: string; note: string }[];
}) {
  const notes = filledChartNotes(trade.chartNotes);
  if (groups.length === 0 && looseNotes.length === 0) return null;
  return (
    <div className="space-y-2">
      {groups.length > 0 && (
        <ScrollRow>
          {groups.map((g) => {
            const label = TIMEFRAME_LABELS[g.timeframe];
            const note = notes.find((n) => n.timeframe === g.timeframe);
            return (
              <figure
                key={g.timeframe}
                className="surface-inset w-44 shrink-0 overflow-hidden select-none @lg:w-52"
              >
                <div className="aspect-video">
                  <ShotCarousel
                    shots={g.shots}
                    alt={`${trade.symbol} ${label} chart`}
                    thumb
                    small
                  />
                </div>
                <figcaption className="space-y-0.5 border-t px-3 py-2">
                  <p className="text-xs font-medium">{label}</p>
                  {note !== undefined && (
                    <p className="line-clamp-3 text-xs whitespace-pre-wrap text-muted-foreground">
                      {note.note}
                    </p>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </ScrollRow>
      )}
      {looseNotes.length > 0 && (
        <div className="surface-inset divide-y divide-border">
          {looseNotes.map((n) => (
            <div key={n.timeframe} className="grid grid-cols-[4.5rem_1fr] gap-3 p-3 text-sm">
              <span className="text-xs font-medium text-muted-foreground">{n.label}</span>
              <span className="whitespace-pre-wrap">{n.note}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
