import { CalendarCheck, RefreshCw } from "lucide-react";
import { useState } from "react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalBody, ModalFooter } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DayItemRow } from "@/features/life/day-checklist";
import { STATUS_INFO } from "@/features/life/life-status";
import { WEEKDAY_NAMES, dayStatus, logOf, planFor, weekdayOf } from "@/lib/life";
import { longDay } from "@/lib/life-format";
import { cn } from "@/lib/utils";
import type { Life } from "@/providers/use-life";
import type { DayStatus } from "@/types/life";

type Mode = "view" | "fix" | "reason" | "recheck";

function DayBody({
  life,
  day,
  status,
  onClose,
}: {
  life: Life;
  day: string;
  status: DayStatus;
  onClose: () => void;
}) {
  const { state, stats } = life;
  const plan = planFor(state.config, day);
  const log = logOf(state, day);
  const [mode, setMode] = useState<Mode>("view");
  const [text, setText] = useState("");
  const [nudge, setNudge] = useState(false);
  const failed = status === "failed";
  const saved = status === "grace";
  const fixing = mode === "fix";
  const done = (id: string) => saved || log.done.includes(id);
  const row = (id: string, label: string, badge?: string) => (
    <DayItemRow
      key={id}
      text={label}
      done={done(id)}
      badge={badge}
      onToggle={fixing ? () => setNudge(life.correct(day, id)) : undefined}
    />
  );
  const field = saved ? "note" : "reason";
  const current = saved ? log.note : log.reason;
  const canRecheck = failed && stats.tokensLeft > 0;
  const finish = (action: () => void) => () => {
    action();
    setMode("view");
  };

  return (
    <>
      <ModalBody className="grid content-start gap-4">
        <FormSection
          title="Checklist"
          aside={
            failed && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                aria-label={fixing ? "Done editing the checklist" : "Edit checklist"}
                onClick={() => {
                  setNudge(false);
                  setMode(fixing ? "view" : "fix");
                }}
              >
                {fixing ? "Done" : "Edit"}
              </Button>
            )
          }
        >
          {plan.ids.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing was asked on this day.</p>
          )}
          {plan.categories.map(({ category, items }) => (
            <div key={category.id} className="grid gap-0.5">
              <p className="px-2 text-xs font-medium text-muted-foreground">{category.label}</p>
              {items.map((i) => row(i.id, i.text))}
            </div>
          ))}
          {nudge && (
            <p className="rounded-lg border border-primary/30 bg-primary/10 p-2.5 text-xs text-primary">
              {stats.tokensLeft > 0
                ? "Everything done? Spend 1 re-check token to save this day."
                : "You're out of re-check tokens, so this item stays unchecked: the day stays honestly failed."}
            </p>
          )}
        </FormSection>
        {plan.weekly.length > 0 && (
          <FormSection title={`${WEEKDAY_NAMES[weekdayOf(day)]} specifics`}>
            <div className="grid gap-0.5">
              {plan.weekly.map((i) => row(i.id, i.text, i.days.join("/")))}
            </div>
          </FormSection>
        )}
        {(failed || saved) && (
          <FormSection
            title={saved ? "Re-check note" : "Reason"}
            aside={
              mode !== "reason" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  aria-label={saved ? "Edit re-check note" : "Edit reason"}
                  onClick={() => {
                    setText(current ?? "");
                    setMode("reason");
                  }}
                >
                  Edit
                </Button>
              )
            }
          >
            {mode === "reason" ? (
              <div className="grid gap-2">
                <Textarea
                  name="reason"
                  aria-label={saved ? "Re-check note" : "Reason"}
                  autoFocus
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    saved ? "Optional note about this re-check…" : "What got in the way?"
                  }
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setMode("view")}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={finish(() => life.setText(day, field, text))}
                  >
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <p
                className={cn(
                  "text-sm whitespace-pre-wrap",
                  current === null && "text-muted-foreground italic",
                )}
              >
                {current ?? (saved ? "No note added yet." : "No reason logged yet.")}
              </p>
            )}
          </FormSection>
        )}
        {mode === "recheck" && (
          <FormSection title="Re-check this day">
            <FormField label="Note (optional)" htmlFor="recheck-note">
              <Textarea
                id="recheck-note"
                name="recheckNote"
                autoFocus
                rows={2}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g. caught up later that day, a one-off exception…"
              />
            </FormField>
          </FormSection>
        )}
      </ModalBody>
      <ModalFooter>
        {mode === "recheck" ? (
          <>
            <Button type="button" variant="ghost" onClick={() => setMode("view")}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                life.recheck(day, text);
                setMode("view");
              }}
            >
              <RefreshCw className="size-4" /> Confirm re-check
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="ghost" onClick={onClose}>
              Close
            </Button>
            {canRecheck && (
              <Button
                type="button"
                onClick={() => {
                  setText("");
                  setMode("recheck");
                }}
              >
                <RefreshCw className="size-4" /> Use 1 re-check token ({stats.tokensLeft} left)
              </Button>
            )}
            {saved && (
              <Button type="button" variant="outline" onClick={() => life.undoRecheck(day)}>
                Undo re-check (refund token)
              </Button>
            )}
          </>
        )}
      </ModalFooter>
    </>
  );
}

/**
 * One day of the challenge: how it went, its checklist (a failed day can be corrected, but never
 * turned green by editing: only a re-check token saves it), the reason it was missed, and the
 * re-check actions. Controlled: `day` null = closed.
 */
export function DayDetailsDialog({
  life,
  day,
  onClose,
}: {
  life: Life;
  day: string | null;
  onClose: () => void;
}) {
  const status = day === null ? "upcoming" : dayStatus(life.state, day, life.today);
  const info = STATUS_INFO[status];
  const n = life.stats.grid.find((g) => g.day === day)?.n;
  return (
    <ModalShell
      open={day !== null}
      onOpenChange={(open) => !open && onClose()}
      icon={CalendarCheck}
      tone={info.tone}
      title={`Day ${n ?? ""}`.trim()}
      description={day === null ? "Day details" : longDay(day)}
      badges={
        <span
          className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", info.pill)}
        >
          {info.label}
        </span>
      }
    >
      {day !== null && (
        <DayBody key={day} life={life} day={day} status={status} onClose={onClose} />
      )}
    </ModalShell>
  );
}
