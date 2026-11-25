import { Pencil, RefreshCw, Settings2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { SegmentedControl } from "@/components/common/segmented-control";
import { SettingRow } from "@/components/common/setting-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DailyRoutinesEditor } from "@/features/life/daily-routines-editor";
import { ManagePresetsDialog } from "@/features/life/manage-presets-dialog";
import { PresetBar } from "@/features/life/preset-bar";
import { StartConfirmDialog } from "@/features/life/start-confirm-dialog";
import { useChallengeDraft } from "@/features/life/use-challenge-draft";
import { WeeklyRoutinesEditor } from "@/features/life/weekly-routines-editor";
import { EMPTY_CONFIG, MAX_DAYS, MAX_TOKENS } from "@/lib/life";
import { configError } from "@/lib/life-actions";
import { BUILT_IN_PRESETS, configFromTemplate } from "@/lib/life-presets";
import type { Life } from "@/providers/use-life";

export type ChallengeMode = "configure" | "edit";
export type ChallengeTemplate = (typeof BUILT_IN_PRESETS)[number];

const DURATIONS = [7, 14, 21, 30, 60, 90];
const DURATION_OPTIONS = [
  ...DURATIONS.map((d) => ({ value: String(d), label: `${d} days` })),
  { value: "custom", label: "Custom" },
] as const;

type Pending =
  | { kind: "category"; id: string; name: string }
  | { kind: "item"; categoryId: string; id: string; name: string }
  | { kind: "weekly"; id: string; name: string };

function ChallengeForm({
  life,
  mode,
  template,
  onDone,
}: {
  life: Life;
  mode: ChallengeMode;
  template: ChallengeTemplate | null;
  onDone: () => void;
}) {
  const { today, state } = life;
  const edit = mode === "edit";
  const d = useChallengeDraft(
    edit ? state.config : template ? configFromTemplate(template, today) : EMPTY_CONFIG,
    today,
  );
  const { draft } = d;
  const [custom, setCustom] = useState(false);
  const [managing, setManaging] = useState(false);
  const [guard, setGuard] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [removing, setRemoving] = useState<Pending | null>(null);
  const error = configError(draft);
  const durationValue =
    custom || !DURATIONS.includes(draft.durationDays) ? "custom" : String(draft.durationDays);
  const number = (value: string) => (value === "" ? Number.NaN : Number(value));

  function begin() {
    life.start(draft);
    toast.success("Challenge started. Day 1 is today.");
    onDone();
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (error !== null) return;
    if (edit) {
      life.edit(draft);
      toast.success("Challenge updated");
      onDone();
    } else if (state.startDate !== null) setGuard(true);
    else begin();
  }

  const ask = (pending: Pending, hasText: boolean, remove: () => void) =>
    hasText ? setRemoving(pending) : remove();

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <>
          {edit && (
            <Button
              type="button"
              variant="ghost"
              className="text-loss hover:text-loss"
              onClick={() => setResetting(true)}
            >
              <RefreshCw className="size-4" /> Reset challenge
            </Button>
          )}
          <p className="text-xs text-muted-foreground sm:mr-auto sm:self-center">
            {error ?? (edit ? "Progress stays as it is." : "Saving starts a new run from Day 1.")}
          </p>
          <ModalActions
            onCancel={onDone}
            disabled={error !== null}
            submit={edit ? "Save changes" : "Start challenge"}
          />
        </>
      }
    >
      {!edit && <PresetBar d={d} life={life} onManage={() => setManaging(true)} />}
      <FormSection title="Challenge">
        <FormField label="Title" htmlFor="challenge-title">
          <Input
            id="challenge-title"
            name="title"
            placeholder="e.g. Monk Mode, 100-Day Trading Focus"
            value={draft.title}
            onChange={(e) => d.patch({ title: e.target.value })}
          />
        </FormField>
        <FormField label="Motto (optional)" htmlFor="challenge-motto">
          <Input
            id="challenge-motto"
            name="motto"
            placeholder="e.g. Discipline is the bridge between goals and results."
            value={draft.motto}
            onChange={(e) => d.patch({ motto: e.target.value })}
          />
        </FormField>
      </FormSection>
      {!edit && (
        <FormSection title="Length">
          <FormField label="Duration">
            <SegmentedControl
              options={DURATION_OPTIONS}
              value={durationValue}
              onChange={(v) => {
                setCustom(v === "custom");
                if (v !== "custom") d.patch({ durationDays: Number(v) });
              }}
              className="flex-wrap"
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            {durationValue === "custom" && (
              <FormField label={`Days (1–${MAX_DAYS})`} htmlFor="challenge-days">
                <Input
                  id="challenge-days"
                  name="durationDays"
                  type="number"
                  min="1"
                  max={MAX_DAYS}
                  value={Number.isNaN(draft.durationDays) ? "" : draft.durationDays}
                  onChange={(e) => d.patch({ durationDays: number(e.target.value) })}
                />
              </FormField>
            )}
            <FormField
              label="Re-check tokens"
              htmlFor="challenge-tokens"
              hint="How many missed days you can save."
            >
              <Input
                id="challenge-tokens"
                name="recheckTokens"
                type="number"
                min="0"
                max={MAX_TOKENS}
                value={Number.isNaN(draft.recheckTokens) ? "" : draft.recheckTokens}
                onChange={(e) => d.patch({ recheckTokens: number(e.target.value) })}
              />
            </FormField>
          </div>
        </FormSection>
      )}
      <SettingRow
        id="weekly-enabled"
        label="Weekly routines"
        description="Items for certain days only, like meal prep on Sundays."
      >
        <Switch
          id="weekly-enabled"
          name="weeklyEnabled"
          checked={draft.weeklyEnabled}
          onCheckedChange={(on) => d.patch({ weeklyEnabled: on })}
        />
      </SettingRow>
      <DailyRoutinesEditor
        d={d}
        onDeleteCategory={(c) =>
          ask(
            { kind: "category", id: c.id, name: c.label || "this category" },
            c.label.trim() !== "" || c.items.length > 0,
            () => d.removeCategory(c.id),
          )
        }
        onDeleteItem={(c, i) =>
          ask(
            { kind: "item", categoryId: c.id, id: i.id, name: i.text },
            i.text.trim() !== "",
            () => d.removeItem(c.id, i.id),
          )
        }
      />
      {draft.weeklyEnabled && (
        <WeeklyRoutinesEditor
          d={d}
          onDeleteItem={(i) =>
            ask({ kind: "weekly", id: i.id, name: i.text }, i.text.trim() !== "", () =>
              d.removeWeekly(i.id),
            )
          }
        />
      )}
      <ManagePresetsDialog life={life} open={managing} onOpenChange={setManaging} />
      <StartConfirmDialog open={guard} onOpenChange={setGuard} onConfirm={begin} />
      <ConfirmDialog
        open={resetting}
        onOpenChange={setResetting}
        icon={RefreshCw}
        title="Reset challenge?"
        description="Every completed, failed and re-checked day is cleared, with the reasons and the tokens used. Day 1 restarts today. The setup stays."
        confirmLabel="Reset challenge"
        onConfirm={() => {
          life.reset();
          toast.success("Challenge reset. Day 1 is today.");
          onDone();
        }}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Delete “${removing?.name ?? ""}”?`}
        description={
          removing?.kind === "category"
            ? "The category and its items are removed from the setup. Days already finished keep their result."
            : "The item is removed from the setup. Days already finished keep their result."
        }
        onConfirm={() => {
          if (removing?.kind === "category") d.removeCategory(removing.id);
          if (removing?.kind === "item") d.removeItem(removing.categoryId, removing.id);
          if (removing?.kind === "weekly") d.removeWeekly(removing.id);
          setRemoving(null);
        }}
      />
    </ModalForm>
  );
}

/**
 * Configure (a brand-new run from Day 1, optionally from a template) or Edit (title, motto and
 * routines of the running challenge; its days stay). Controlled by the page.
 */
export function ChallengeDialog({
  life,
  open,
  mode,
  template,
  onOpenChange,
}: {
  life: Life;
  open: boolean;
  mode: ChallengeMode;
  template: ChallengeTemplate | null;
  onOpenChange: (open: boolean) => void;
}) {
  const edit = mode === "edit";
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={edit ? Pencil : Settings2}
      title={edit ? "Edit challenge" : "Configure challenge"}
      description={
        edit
          ? "Change the title, motto and routines. Your days stay as they are."
          : "Set up a new challenge and start it today."
      }
    >
      <ChallengeForm
        life={life}
        mode={mode}
        template={template}
        onDone={() => onOpenChange(false)}
      />
    </ModalShell>
  );
}
