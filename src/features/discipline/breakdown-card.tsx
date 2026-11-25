import type { LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { TagChip } from "@/components/common/tag-chip";
import { inRange, topCounts, type DisciplineRange } from "@/lib/discipline";
import { useJournalColors } from "@/providers/use-journal-colors";
import { cn } from "@/lib/utils";
import type { JournalKind, Trade } from "@/types/trading";

/**
 * "Top Emotions" / "Top Mistakes": how often each name was picked in the reviewed trades of the
 * range the page picked, most picked first, each with a bar relative to the top one.
 */
export function BreakdownCard({
  title,
  icon: Icon,
  iconClassName,
  kind,
  pick,
  empty,
  trades,
  range,
}: {
  title: string;
  icon: LucideIcon;
  iconClassName: string;
  kind: JournalKind;
  pick: (t: Trade) => string[];
  empty: string;
  trades: Trade[];
  range: DisciplineRange;
}) {
  const colorOf = useJournalColors();
  const rows = useMemo(
    () =>
      topCounts(
        trades.filter((t) => inRange(t, range)),
        pick,
      ).slice(0, 6),
    [trades, range, pick],
  );
  const top = rows[0]?.count ?? 1;

  return (
    <section className="surface-inset flex flex-col gap-4 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className={cn("size-4", iconClassName)} />
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid grid-cols-[fit-content(10rem)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3">
          {rows.map(({ name, count }) => (
            <li key={name} className="contents">
              <TagChip label={name} color={colorOf(kind, name)} className="justify-self-start" />
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(count / top) * 100}%` }}
                />
              </div>
              <span className="num min-w-6 text-right text-sm">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
