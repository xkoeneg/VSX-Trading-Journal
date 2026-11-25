import { useState } from "react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChoiceButton } from "@/features/playbook/choice-button";
import { IconPicker } from "@/components/common/icon-picker";
import { iconByName } from "@/components/common/playbook-icons";
import { RuleRow } from "@/features/playbook/rule-row";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import {
  BULLET_LABEL,
  SEVERITY_COLOR,
  SEVERITY_LABEL,
  TEXT_SIZE_LABEL,
  draftFromItem,
  inputFromDraft,
  isDraftReady,
  newRuleDraft,
  type RuleDraft,
} from "@/lib/playbook";
import { cn } from "@/lib/utils";
import {
  RULE_BULLETS,
  RULE_SEVERITIES,
  RULE_TEXT_SIZES,
  type PlaybookItem,
  type PlaybookPillar,
} from "@/types/playbook";

/**
 * The add / edit form of a rule, in three blocks: where it goes and how serious it is, what
 * it says, and how it looks (with a live preview). It lives inside the dialog, so it starts fresh on
 * every open. `item` = edit, null = a new rule under `pillarId`.
 */
export function RuleForm({
  pillars,
  pillarId,
  item,
  onSave,
  onCancel,
}: {
  pillars: readonly PlaybookPillar[];
  pillarId: string;
  item: PlaybookItem | null;
  onSave: (draft: RuleDraft, id: string | null) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<RuleDraft>(() =>
    item ? draftFromItem(item) : newRuleDraft(pillarId),
  );
  const set = (patch: Partial<RuleDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const pillarIcon = iconByName(pillars.find((p) => p.id === draft.pillarId)?.icon ?? null);
  const ready = isDraftReady(draft);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ready) onSave(draft, item?.id ?? null);
  }

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <ModalActions
          onCancel={onCancel}
          disabled={!ready}
          submit={item ? "Save changes" : "Add rule"}
        />
      }
    >
      <FormSection title="Classification">
        <FormField label="Pillar">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {pillars.map((p) => {
              const Icon = iconByName(p.icon);
              return (
                <ChoiceButton
                  key={p.id}
                  active={draft.pillarId === p.id}
                  onClick={() => set({ pillarId: p.id })}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{p.name}</span>
                </ChoiceButton>
              );
            })}
          </div>
        </FormField>
        <FormField label="Severity">
          <div className="grid grid-cols-3 gap-2">
            {RULE_SEVERITIES.map((severity) => {
              const style = JOURNAL_COLOR_STYLES[SEVERITY_COLOR[severity]];
              return (
                <ChoiceButton
                  key={severity}
                  active={draft.severity === severity}
                  activeClassName={style.chip}
                  onClick={() => set({ severity })}
                >
                  <span className={cn("size-1.5 shrink-0 rounded-full", style.dot)} />
                  {SEVERITY_LABEL[severity]}
                </ChoiceButton>
              );
            })}
          </div>
        </FormField>
      </FormSection>
      <FormSection title="Rule details">
        <FormField label="Rule title" htmlFor="rule-title">
          <Input
            id="rule-title"
            name="title"
            autoComplete="off"
            autoFocus={item === null}
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Never move my stop loss"
          />
        </FormField>
        <FormField
          label="Lesson learned (optional)"
          htmlFor="rule-lesson"
          hint="Shown under the title in small muted text."
        >
          <Textarea
            id="rule-lesson"
            name="lesson"
            rows={3}
            value={draft.description}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="Moving it cost me $450 last Friday. Wait for the retest."
          />
        </FormField>
        <FormField label="Category (optional)" htmlFor="rule-category">
          <Input
            id="rule-category"
            name="category"
            autoComplete="off"
            value={draft.category}
            onChange={(e) => set({ category: e.target.value })}
            placeholder="e.g. Prop firm rule"
          />
        </FormField>
      </FormSection>
      <FormSection title="Appearance">
        <div className="rounded-lg border border-dashed bg-background/40">
          <RuleRow
            flat
            number={1}
            pillarIcon={pillarIcon}
            item={{ id: "preview", position: 0, ...inputFromDraft(draft) }}
          />
        </div>
        <IconPicker
          kind={draft.iconKind}
          value={draft.iconValue}
          color={draft.color}
          fallback={pillarIcon}
          onChange={set}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="List style">
            <div className="grid grid-cols-3 gap-2">
              {RULE_BULLETS.map((bullet) => (
                <ChoiceButton
                  key={bullet}
                  active={draft.bullet === bullet}
                  onClick={() => set({ bullet })}
                >
                  {BULLET_LABEL[bullet]}
                </ChoiceButton>
              ))}
            </div>
          </FormField>
          <FormField label="Text size">
            <div className="grid grid-cols-3 gap-2">
              {RULE_TEXT_SIZES.map((textSize) => (
                <ChoiceButton
                  key={textSize}
                  active={draft.textSize === textSize}
                  onClick={() => set({ textSize })}
                >
                  {TEXT_SIZE_LABEL[textSize]}
                </ChoiceButton>
              ))}
            </div>
          </FormField>
        </div>
      </FormSection>
    </ModalForm>
  );
}
