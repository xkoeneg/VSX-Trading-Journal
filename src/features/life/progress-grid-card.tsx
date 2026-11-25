import { SectionCard } from "@/components/common/section-card";
import { STATUS_INFO } from "@/features/life/life-status";
import { gridColumns, type LifeStats } from "@/lib/life";
import { cn } from "@/lib/utils";
import type { DayStatus } from "@/types/life";

const LEGEND: DayStatus[] = ["complete", "failed", "grace", "pending", "upcoming"];

/**
 * Every day of the challenge as a tile, coloured by how it went. The number of columns follows the
 * length of the challenge. A tile opens that day; a small dot means a reason or note was logged.
 */
export function ProgressGridCard({
  stats,
  today,
  onOpenDay,
}: {
  stats: LifeStats;
  today: string;
  onOpenDay: (day: string) => void;
}) {
  const cols = gridColumns(stats.grid.length);
  return (
    <SectionCard title="Challenge progress" meta={`${stats.grid.length} days`}>
      <div
        style={{ "--cols-phone": cols.phone, "--cols": cols.desktop } as React.CSSProperties}
        className="grid grid-cols-[repeat(var(--cols-phone),minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))] sm:gap-2"
      >
        {stats.grid.map((g) => (
          <button
            key={g.day}
            type="button"
            aria-label={`Day ${g.n}: ${STATUS_INFO[g.status].label}`}
            onClick={() => onOpenDay(g.day)}
            className={cn(
              "num relative grid aspect-square place-items-center rounded-lg border text-xs font-medium transition-transform hover:scale-105",
              STATUS_INFO[g.status].tile,
              g.day === today && "ring-2 ring-primary ring-offset-2 ring-offset-background",
            )}
          >
            {g.n}
            {g.logged && (
              <span className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-foreground/60" />
            )}
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
        {LEGEND.map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", STATUS_INFO[status].dot)} />
            {STATUS_INFO[status].label}
          </span>
        ))}
      </div>
    </SectionCard>
  );
}
