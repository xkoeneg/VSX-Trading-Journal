import { FormSection } from "@/components/common/form-section";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { Input } from "@/components/ui/input";
import { AddItemRow } from "@/features/life/add-item-row";
import { RoutineBlock } from "@/features/life/routine-block";
import type { ChallengeDraft } from "@/features/life/use-challenge-draft";
import { cn } from "@/lib/utils";
import { WEEKDAYS, type WeeklyItem } from "@/types/life";

/** Items that only apply on some weekdays: each has a name and the days it applies to. */
export function WeeklyRoutinesEditor({
  d,
  onDeleteItem,
}: {
  d: ChallengeDraft;
  onDeleteItem: (item: WeeklyItem) => void;
}) {
  return (
    <FormSection title="Weekly routines">
      {d.draft.weekly.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Items for certain days only, like meal prep on Sundays.
        </p>
      )}
      <div className="grid gap-3">
        {d.draft.weekly.map((item) => (
          <RoutineBlock key={item.id} color="blue">
            <div className="flex items-center gap-2">
              <Input
                name={`weekly-${item.id}`}
                aria-label="Weekly item"
                className="h-8 text-sm"
                value={item.text}
                onChange={(e) => d.renameWeekly(item.id, e.target.value)}
              />
              <RowActions>
                <DeleteAction
                  label={`Delete weekly item ${item.text || "(empty)"}`}
                  onClick={() => onDeleteItem(item)}
                />
              </RowActions>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label={`Days for ${item.text}`}
            >
              {WEEKDAYS.map((day) => {
                const on = item.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    onClick={() => d.toggleDay(item.id, day)}
                    className={cn(
                      "w-10 rounded-md border py-1 text-xs font-medium transition-colors",
                      on
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            {item.days.length === 0 && (
              <p className="text-xs text-chart-3">
                Pick at least one day, or this item never shows.
              </p>
            )}
          </RoutineBlock>
        ))}
      </div>
      <AddItemRow label="weekly routines" onAdd={d.addWeekly} />
    </FormSection>
  );
}
