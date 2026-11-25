import { Plus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { CreatableMultiSelect } from "@/components/common/creatable-multi-select";
import { CreatableSelect } from "@/components/common/creatable-select";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NoticeImageStrip } from "@/features/notices/notice-image-strip";
import { NoticePartEditor } from "@/features/notices/notice-part-editor";
import { useUploadedImages } from "@/features/notices/use-uploaded-images";
import { NOTICE_META, STARTER_SESSIONS, cleanParts, noticeImagePaths } from "@/lib/notices";
import { shiftAt } from "@/lib/strategy";
import { useJournalOptions } from "@/providers/use-journal-options";
import type { NoticeInput, NoticePart, NoticeType } from "@/types/notices";

const TYPE_OPTIONS = [
  { value: "insight", label: "Insight", activeClassName: "bg-profit/15 text-profit shadow-sm" },
  { value: "mistake", label: "Trap", activeClassName: "bg-loss/15 text-loss shadow-sm" },
] as const;

const hasContent = (part: NoticePart) =>
  part.title.trim() !== "" || part.notes.trim() !== "" || part.images.length > 0;

const newPart = (): NoticePart => ({ id: crypto.randomUUID(), title: "", notes: "", images: [] });

/**
 * The add / edit form of a notice, built like the playbook's strategy form: blocks of fields, a
 * picture strip, and numbered parts (each with notes and pictures). It lives inside the dialog, so
 * it starts fresh on every open. Pictures are sent to storage as soon as they are picked; the ones
 * that never get saved (cancelled, or removed again) are deleted again here.
 */
export function NoticeForm({
  initial,
  editing,
  knownSessions,
  onSave,
  onClose,
}: {
  initial: NoticeInput;
  editing: boolean;
  knownSessions: string[];
  onSave: (notice: NoticeInput) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<NoticeInput>(initial);
  const [removing, setRemoving] = useState<NoticePart | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const { onUploaded, settle } = useUploadedImages(noticeImagePaths(initial));
  const mistakes = useJournalOptions("mistake");
  const trap = draft.type === "mistake";
  const ready = draft.title.trim() !== "";

  const patch = (change: Partial<NoticeInput>) => setDraft((d) => ({ ...d, ...change }));
  const editPart = (id: string, change: (part: NoticePart) => NoticePart) =>
    setDraft((d) => ({ ...d, parts: d.parts.map((p) => (p.id === id ? change(p) : p)) }));

  const sessions = useMemo(
    () =>
      [...new Set([...STARTER_SESSIONS, ...knownSessions, ...added, draft.session ?? ""])].filter(
        Boolean,
      ),
    [knownSessions, added, draft.session],
  );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    const final: NoticeInput = {
      ...draft,
      title: draft.title.trim(),
      session: trap ? null : draft.session || null,
      asset: trap ? null : draft.asset?.trim() || null,
      tags: trap ? draft.tags : [],
      consequence: trap ? draft.consequence : "",
      fixHeadline: trap ? draft.fixHeadline : "",
      fixDetails: trap ? draft.fixDetails : "",
      parts: cleanParts(draft.parts),
    };
    settle(noticeImagePaths(final));
    onSave(final);
  }

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <ModalActions
          onCancel={onClose}
          disabled={!ready}
          submit={editing ? "Save changes" : "Add notice"}
        />
      }
    >
      <FormSection title="Notice">
        <SegmentedControl<NoticeType>
          options={TYPE_OPTIONS}
          value={draft.type}
          onChange={(type) => patch({ type })}
          size="md"
          className="w-full [&>button]:flex-1"
        />
        <p className="text-xs text-muted-foreground">{NOTICE_META[draft.type].description}.</p>
        <FormField label="Title" htmlFor="notice-title">
          <Input
            id="notice-title"
            name="title"
            autoComplete="off"
            autoFocus={!editing}
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder={trap ? "Chasing the 9:30 AM spike" : "London open liquidity sweep"}
          />
        </FormField>
        {trap ? (
          <FormField label="Mistakes (optional)" htmlFor="notice-tags">
            <CreatableMultiSelect
              id="notice-tags"
              name="tags"
              values={draft.tags}
              onChange={(tags) => patch({ tags })}
              options={mistakes.options}
              onCreate={mistakes.add}
              onReorder={mistakes.reorder}
              onRecolor={mistakes.recolor}
              onDelete={mistakes.remove}
              placeholder="Pick or type a mistake"
            />
          </FormField>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Session (optional)" htmlFor="notice-session">
              <CreatableSelect
                id="notice-session"
                name="session"
                value={draft.session ?? ""}
                onChange={(session) => patch({ session })}
                groups={[{ options: sessions.map((value) => ({ value })) }]}
                onCreate={(s) => setAdded((prev) => [...prev, s])}
                placeholder="Pick or type a session"
              />
            </FormField>
            <FormField label="Asset (optional)" htmlFor="notice-asset">
              <Input
                id="notice-asset"
                name="asset"
                autoComplete="off"
                value={draft.asset ?? ""}
                onChange={(e) => patch({ asset: e.target.value })}
                placeholder="NQ Futures"
              />
            </FormField>
          </div>
        )}
      </FormSection>

      <FormSection title="Charts">
        <NoticeImageStrip
          label="chart"
          paths={draft.images}
          onUploaded={onUploaded}
          onChange={(update) => setDraft((d) => ({ ...d, images: update(d.images) }))}
        />
        <p className="text-xs text-muted-foreground">The first picture is the cover.</p>
      </FormSection>

      <FormSection title={trap ? "What happened" : "Key takeaway"}>
        <FormField label="Card summary" htmlFor="notice-headline">
          <Input
            id="notice-headline"
            name="headline"
            autoComplete="off"
            value={draft.headline}
            onChange={(e) => patch({ headline: e.target.value })}
            placeholder={trap ? "Chased the 9:30 spike." : "Fades hold at the range high."}
          />
        </FormField>
        <FormField label="Full note (optional)" htmlFor="notice-details">
          <Textarea
            id="notice-details"
            name="details"
            rows={3}
            value={draft.details}
            onChange={(e) => patch({ details: e.target.value })}
            placeholder={
              trap
                ? "Describe the setup and the behaviour."
                : "What you noticed and how to use it next time."
            }
          />
        </FormField>
      </FormSection>

      {trap && (
        <>
          <FormSection title="Consequence">
            <Textarea
              id="notice-consequence"
              name="consequence"
              aria-label="Consequence"
              rows={2}
              value={draft.consequence}
              onChange={(e) => patch({ consequence: e.target.value })}
              placeholder="Full stop loss and a revenge trade."
            />
          </FormSection>
          <FormSection title="Prevention">
            <FormField label="Card summary" htmlFor="notice-fix-headline">
              <Input
                id="notice-fix-headline"
                name="fixHeadline"
                autoComplete="off"
                value={draft.fixHeadline}
                onChange={(e) => patch({ fixHeadline: e.target.value })}
                placeholder="Wait for the retest."
              />
            </FormField>
            <FormField label="Full note (optional)" htmlFor="notice-fix-details">
              <Textarea
                id="notice-fix-details"
                name="fixDetails"
                rows={2}
                value={draft.fixDetails}
                onChange={(e) => patch({ fixDetails: e.target.value })}
                placeholder="The actionable fix."
              />
            </FormField>
          </FormSection>
        </>
      )}

      <FormSection title="Breakdown">
        {draft.parts.map((part, i) => (
          <NoticePartEditor
            key={part.id}
            index={i}
            count={draft.parts.length}
            part={part}
            titlePlaceholder={
              trap ? "e.g. What led into the trap" : "e.g. The sweep and the reaction"
            }
            onUploaded={onUploaded}
            onChange={(change) => editPart(part.id, (p) => ({ ...p, ...change }))}
            onImages={(update) => editPart(part.id, (p) => ({ ...p, images: update(p.images) }))}
            onMove={(delta) => patch({ parts: shiftAt(draft.parts, i, delta) })}
            onRemove={() =>
              hasContent(part)
                ? setRemoving(part)
                : patch({ parts: draft.parts.filter((p) => p.id !== part.id) })
            }
          />
        ))}
        <Button
          type="button"
          variant="outline"
          className="bg-card"
          onClick={() => patch({ parts: [...draft.parts, newPart()] })}
        >
          <Plus className="size-4" /> Add part
        </Button>
      </FormSection>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Delete “${removing?.title || "this part"}”?`}
        description="This removes the part and its pictures once you save the notice."
        onConfirm={() => {
          if (removing) patch({ parts: draft.parts.filter((p) => p.id !== removing.id) });
          setRemoving(null);
        }}
      />
    </ModalForm>
  );
}
