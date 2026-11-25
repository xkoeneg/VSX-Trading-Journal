import { CalendarDays, Check, CheckCheck } from "lucide-react";
import { AccentTile } from "@/components/common/accent-tile";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { WEEKDAY_NAMES, countDone, logOf, planFor, weekdayOf } from "@/lib/life";
import { longDay } from "@/lib/life-format";
import { cn } from "@/lib/utils";
import type { Life } from "@/providers/use-life";

function ItemToggle({
  text,
  checked,
  onToggle,
}: {
  text: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted/50"
    >
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
          checked ? "border-profit bg-profit text-background" : "border-muted-foreground/40",
        )}
      >
        {checked && <Check className="size-3.5" />}
      </span>
      <span className={cn("min-w-0", checked && "text-muted-foreground line-through")}>{text}</span>
    </button>
  );
}

/** One group of the checklist: its tile, its name and how many of its items are done. */
function Group({
  title,
  tile,
  done,
  total,
  children,
}: {
  title: string;
  tile: React.ReactNode;
  done: number;
  total: number;
  children: React.ReactNode;
}) {
  return (
    <div className="surface-inset p-4">
      <div className="mb-2 flex items-center gap-2.5">
        {tile}
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h3>
        <span
          className={cn("num text-xs", done === total ? "text-profit" : "text-muted-foreground")}
        >
          {done}/{total}
        </span>
      </div>
      <div className="grid">{children}</div>
    </div>
  );
}

/**
 * Today's checklist: every daily category with its items, then the items that belong to today's
 * weekday. "Complete all" ticks everything at once.
 */
export function DailyChecklistCard({ life }: { life: Life }) {
  const { state, today, stats } = life;
  const plan = planFor(state.config, today);
  const log = logOf(state, today);
  const checked = (id: string) => log.done.includes(id);
  const inside = stats.dayNumber !== null && stats.endDate !== null && today <= stats.endDate;
  const allDone = plan.ids.length > 0 && countDone(plan, log) === plan.ids.length;

  return (
    <SectionCard
      title="Today's checklist"
      meta={longDay(today)}
      action={
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="bg-card"
          disabled={!inside || plan.ids.length === 0 || allDone}
          onClick={() => life.completeAll(today)}
        >
          <CheckCheck className="size-4" /> Complete all
        </Button>
      }
    >
      {!inside ? (
        <p className="surface-inset p-6 text-center text-sm text-muted-foreground">
          This challenge is over. Start a new one from “Edit challenge”.
        </p>
      ) : plan.ids.length === 0 ? (
        <p className="surface-inset p-6 text-center text-sm text-muted-foreground">
          Nothing is asked of you today. Add routines in “Edit challenge”.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plan.categories.map(({ category, items }) => (
            <Group
              key={category.id}
              title={category.label}
              tile={
                <AccentTile
                  size="sm"
                  color={category.color}
                  kind={category.iconKind}
                  value={category.iconValue}
                />
              }
              done={items.filter((i) => checked(i.id)).length}
              total={items.length}
            >
              {items.map((item) => (
                <ItemToggle
                  key={item.id}
                  text={item.text}
                  checked={checked(item.id)}
                  onToggle={() => life.toggle(today, item.id)}
                />
              ))}
            </Group>
          ))}
          {plan.weekly.length > 0 && (
            <Group
              title={`${WEEKDAY_NAMES[weekdayOf(today)]} specifics`}
              tile={
                <span className="grid size-6 place-items-center rounded-md border border-primary/30 bg-primary/10 text-primary">
                  <CalendarDays className="size-3.5" />
                </span>
              }
              done={plan.weekly.filter((i) => checked(i.id)).length}
              total={plan.weekly.length}
            >
              {plan.weekly.map((item) => (
                <ItemToggle
                  key={item.id}
                  text={item.text}
                  checked={checked(item.id)}
                  onToggle={() => life.toggle(today, item.id)}
                />
              ))}
            </Group>
          )}
        </div>
      )}
    </SectionCard>
  );
}
