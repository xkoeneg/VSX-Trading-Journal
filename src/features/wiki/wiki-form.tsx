import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { CreatableSelect } from "@/components/common/creatable-select";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NoticeImageStrip } from "@/features/notices/notice-image-strip";
import { useUploadedImages } from "@/features/notices/use-uploaded-images";
import { WikiRelatedPicker } from "@/features/wiki/wiki-related-picker";
import { categoryTabs, cleanRules } from "@/lib/wiki";
import type { WikiEntry, WikiInput } from "@/types/wiki";

/**
 * The add / edit form of a concept, built like the playbook's strategy form: blocks of fields and
 * a picture strip. It lives inside the dialog, so it starts fresh on every open. Pictures are sent
 * to storage as soon as they are picked; the ones that never get saved (cancelled, or removed
 * again) are deleted again here. Criteria are one row each: Enter in a row opens the next one.
 */
export function WikiForm({
  initial,
  editing,
  entries,
  onSave,
  onClose,
}: {
  initial: WikiInput;
  editing: boolean;
  entries: readonly WikiEntry[];
  onSave: (entry: WikiInput) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<WikiInput>(initial);
  const [removeAt, setRemoveAt] = useState<number | null>(null);
  const [created, setCreated] = useState<string[]>([]);
  const [focusLast, setFocusLast] = useState(false);
  const { onUploaded, settle } = useUploadedImages(initial.images);
  const ready = draft.title.trim() !== "";

  const patch = (change: Partial<WikiInput>) => setDraft((d) => ({ ...d, ...change }));
  const categories = useMemo(
    () => [...new Set([...categoryTabs(entries), ...created, draft.category])].filter(Boolean),
    [entries, created, draft.category],
  );

  const setRule = (i: number, text: string) =>
    patch({ keyRules: draft.keyRules.map((r, at) => (at === i ? text : r)) });
  const addRule = () => {
    setFocusLast(true);
    patch({ keyRules: [...draft.keyRules, ""] });
  };
  const dropRule = (i: number) => {
    if ((draft.keyRules[i] ?? "").trim() === "") {
      patch({ keyRules: draft.keyRules.filter((_, at) => at !== i) });
    } else {
      setRemoveAt(i);
    }
  };

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    const final: WikiInput = {
      ...draft,
      title: draft.title.trim(),
      category: draft.category.trim() || "PD Arrays",
      keyRules: cleanRules(draft.keyRules),
      bestSession: draft.bestSession.trim(),
      timeframe: draft.timeframe.trim(),
    };
    settle(final.images);
    onSave(final);
  }

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <ModalActions
          onCancel={onClose}
          disabled={!ready}
          submit={editing ? "Save changes" : "Add concept"}
        />
      }
    >
      <FormSection title="Concept">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Title" htmlFor="wiki-title">
            <Input
              id="wiki-title"
              name="title"
              autoComplete="off"
              autoFocus={!editing}
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="Order Block"
            />
          </FormField>
          <FormField label="Category" htmlFor="wiki-category">
            <CreatableSelect
              id="wiki-category"
              name="category"
              value={draft.category}
              onChange={(category) => patch({ category })}
              groups={[{ options: categories.map((value) => ({ value })) }]}
              onCreate={(c) => setCreated((prev) => [...prev, c])}
              placeholder="Pick or type a category"
            />
          </FormField>
        </div>
        <FormField label="Core definition (optional)" htmlFor="wiki-content">
          <Textarea
            id="wiki-content"
            name="content"
            rows={4}
            value={draft.content}
            onChange={(e) => patch({ content: e.target.value })}
            placeholder="A short description of the concept."
          />
        </FormField>
      </FormSection>

      <FormSection title="Diagrams">
        <NoticeImageStrip
          label="diagram"
          paths={draft.images}
          onUploaded={onUploaded}
          onChange={(update) => setDraft((d) => ({ ...d, images: update(d.images) }))}
        />
        <p className="text-xs text-muted-foreground">The first picture is shown first.</p>
      </FormSection>

      <FormSection title="Entry criteria">
        {draft.keyRules.map((rule, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              name={`rule-${i}`}
              aria-label={`Criterion ${i + 1}`}
              autoComplete="off"
              value={rule}
              autoFocus={focusLast && i === draft.keyRules.length - 1}
              onChange={(e) => setRule(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addRule();
                }
              }}
              placeholder="e.g. Must be formed by a displacement candle"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 text-muted-foreground hover:text-loss"
              aria-label={`Delete criterion ${i + 1}`}
              onClick={() => dropRule(i)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" className="bg-card" onClick={addRule}>
          <Plus className="size-4" /> Add criterion
        </Button>
      </FormSection>

      <FormSection title="Best conditions">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Best session (optional)" htmlFor="wiki-session">
            <Input
              id="wiki-session"
              name="bestSession"
              autoComplete="off"
              value={draft.bestSession}
              onChange={(e) => patch({ bestSession: e.target.value })}
              placeholder="NY Open"
            />
          </FormField>
          <FormField label="Timeframe (optional)" htmlFor="wiki-timeframe">
            <Input
              id="wiki-timeframe"
              name="timeframe"
              autoComplete="off"
              value={draft.timeframe}
              onChange={(e) => patch({ timeframe: e.target.value })}
              placeholder="5m / 15m, bias from 1H"
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Notes">
        <FormField label="Context notes (optional)" htmlFor="wiki-notes">
          <Textarea
            id="wiki-notes"
            name="contextNotes"
            rows={3}
            value={draft.contextNotes}
            onChange={(e) => patch({ contextNotes: e.target.value })}
            placeholder="When it fails and what to watch for."
          />
        </FormField>
      </FormSection>

      <FormSection title="Related concepts">
        <WikiRelatedPicker
          entries={entries}
          selfId={draft.id}
          value={draft.related}
          onChange={(related) => patch({ related })}
        />
      </FormSection>

      <ConfirmDialog
        open={removeAt !== null}
        onOpenChange={(open) => !open && setRemoveAt(null)}
        title={`Delete “${removeAt === null ? "" : (draft.keyRules[removeAt] ?? "") || "this criterion"}”?`}
        description="This removes the criterion once you save the concept."
        onConfirm={() => {
          if (removeAt !== null)
            patch({ keyRules: draft.keyRules.filter((_, at) => at !== removeAt) });
          setRemoveAt(null);
        }}
      />
    </ModalForm>
  );
}
