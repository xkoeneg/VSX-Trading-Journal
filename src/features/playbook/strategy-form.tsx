import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImageStrip } from "@/features/playbook/image-strip";
import { PlaybookRemoveDialog, type RemoveTarget } from "@/features/playbook/remove-dialog";
import { StepEditor } from "@/features/playbook/step-editor";
import {
  cleanStrategy,
  isStrategyReady,
  newStep,
  newStrategyDraft,
  shiftAt,
  strategyImages,
} from "@/lib/strategy";
import { removePlaybookImagesQuietly } from "@/lib/supabase/playbook-storage";
import type { PlaybookStrategy, StrategyInput, StrategyStep } from "@/types/playbook";

const hasContent = (step: StrategyStep) =>
  step.title.trim() !== "" || step.notes.trim() !== "" || step.images.length > 0;

/**
 * The add / edit form of a strategy, in three blocks: its name, its example pictures and
 * its entry steps (each with notes and pictures). It lives inside the dialog, so it starts fresh on
 * every open. Pictures are sent to storage as soon as they are picked; the ones that never get saved
 * (cancelled, or removed again) are deleted again here.
 */
export function StrategyForm({
  strategy,
  onSave,
  onCancel,
}: {
  strategy: PlaybookStrategy | null;
  onSave: (strategy: StrategyInput) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<StrategyInput>(() => strategy ?? newStrategyDraft());
  const [removing, setRemoving] = useState<StrategyStep | null>(null);
  const uploaded = useRef(new Set<string>());
  const saved = useRef(false);
  const ready = isStrategyReady(draft);

  // Closing without saving deletes the pictures that were sent in this session.
  useEffect(
    () => () => {
      if (!saved.current) void removePlaybookImagesQuietly([...uploaded.current]);
    },
    [],
  );

  const patch = (change: Partial<StrategyInput>) => setDraft((d) => ({ ...d, ...change }));
  const editStep = (id: string, change: (step: StrategyStep) => StrategyStep) =>
    setDraft((d) => ({
      ...d,
      steps: d.steps.map((s) => (s.id === id ? change(s) : s)),
    }));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    const clean = cleanStrategy(draft);
    const used = new Set(strategyImages(clean));
    void removePlaybookImagesQuietly([...uploaded.current].filter((path) => !used.has(path)));
    saved.current = true;
    onSave(clean);
  }

  const stepTarget: RemoveTarget | null = removing
    ? { kind: "step", id: removing.id, title: removing.title }
    : null;

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <ModalActions
          onCancel={onCancel}
          disabled={!ready}
          submit={strategy ? "Save changes" : "Add strategy"}
        />
      }
    >
      <FormSection title="Strategy">
        <FormField label="Name" htmlFor="strategy-title">
          <Input
            id="strategy-title"
            name="title"
            autoComplete="off"
            autoFocus={strategy === null}
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder="Opening range breakout"
          />
        </FormField>
        <FormField label="Summary (optional)" htmlFor="strategy-summary">
          <Textarea
            id="strategy-summary"
            name="summary"
            rows={2}
            value={draft.summary ?? ""}
            onChange={(e) => patch({ summary: e.target.value })}
            placeholder="When it works, and when I leave it alone."
          />
        </FormField>
      </FormSection>
      <FormSection title="Examples">
        <ImageStrip
          strategyId={draft.id}
          label="example picture"
          paths={draft.images}
          onUploaded={(path) => uploaded.current.add(path)}
          onChange={(update) => setDraft((d) => ({ ...d, images: update(d.images) }))}
        />
        <p className="text-xs text-muted-foreground">The first picture is the cover.</p>
        <FormField label="Notes (optional)" htmlFor="strategy-example-notes">
          <Textarea
            id="strategy-example-notes"
            name="exampleNotes"
            rows={3}
            value={draft.exampleNotes ?? ""}
            onChange={(e) => patch({ exampleNotes: e.target.value })}
            placeholder="What these examples show, and what to look for in them."
          />
        </FormField>
      </FormSection>
      <FormSection title="Entry steps">
        {draft.steps.map((step, i) => (
          <StepEditor
            key={step.id}
            strategyId={draft.id}
            index={i}
            count={draft.steps.length}
            step={step}
            onUploaded={(path) => uploaded.current.add(path)}
            onChange={(change) => editStep(step.id, (s) => ({ ...s, ...change }))}
            onImages={(update) => editStep(step.id, (s) => ({ ...s, images: update(s.images) }))}
            onMove={(delta) => patch({ steps: shiftAt(draft.steps, i, delta) })}
            onRemove={() =>
              hasContent(step)
                ? setRemoving(step)
                : patch({ steps: draft.steps.filter((s) => s.id !== step.id) })
            }
          />
        ))}
        <Button
          type="button"
          variant="outline"
          className="bg-card"
          onClick={() => patch({ steps: [...draft.steps, newStep()] })}
        >
          <Plus className="size-4" /> Add step
        </Button>
      </FormSection>
      <PlaybookRemoveDialog
        target={stepTarget}
        onCancel={() => setRemoving(null)}
        onConfirm={(target) => {
          patch({ steps: draft.steps.filter((s) => s.id !== target.id) });
          setRemoving(null);
        }}
      />
    </ModalForm>
  );
}
