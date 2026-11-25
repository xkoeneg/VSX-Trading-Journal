import { Flame } from "lucide-react";
import { shortDay } from "@/lib/life-format";
import type { LifeStats } from "@/lib/life";
import type { ChallengeConfig } from "@/types/life";

/**
 * The top of the page: which challenge is running (title and motto), what day it is and how far
 * along. The bar fills as the days of the challenge pass.
 */
export function ChallengeBanner({
  config,
  startDate,
  stats,
}: {
  config: ChallengeConfig;
  startDate: string;
  stats: LifeStats;
}) {
  const day = stats.dayNumber ?? 0;
  const over = stats.endDate !== null && stats.daysLeft === 0 && day >= config.durationDays;
  return (
    <section className="glass overflow-hidden p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Flame className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Active challenge
            </p>
            <h2 className="truncate text-xl font-semibold tracking-tight">{config.title}</h2>
            {config.motto !== "" && (
              <p className="truncate text-sm text-muted-foreground italic">“{config.motto}”</p>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="num text-2xl font-semibold">
            Day {day}
            <span className="text-base font-normal text-muted-foreground">
              {" "}
              / {config.durationDays}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {shortDay(startDate)} → {stats.endDate !== null && shortDay(stats.endDate)} ·{" "}
            {over ? "Finished" : `${stats.daysLeft} days left`}
          </p>
        </div>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${Math.min(100, (day / config.durationDays) * 100)}%` }}
        />
      </div>
    </section>
  );
}
