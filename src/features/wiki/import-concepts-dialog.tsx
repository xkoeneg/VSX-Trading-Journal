import { Check, Download } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { TagChip } from "@/components/common/tag-chip";
import { categoryColor } from "@/lib/wiki";
import { cn } from "@/lib/utils";
import type { StandardConcept } from "@/types/wiki";

/** The checklist inside the dialog; it mounts fresh on every open, so everything starts ticked. */
function ImportForm({
  concepts,
  onImport,
  onClose,
}: {
  concepts: readonly StandardConcept[];
  onImport: (picked: StandardConcept[]) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(concepts.map((c) => c.title)));
  const toggle = (title: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(title)) next.add(title);
      return next;
    });
  const all = picked.size === concepts.length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (picked.size === 0) return;
    onImport(concepts.filter((c) => picked.has(c.title)));
  };

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <ModalActions
          onCancel={onClose}
          disabled={picked.size === 0}
          submit={`Import ${picked.size}`}
        />
      }
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Starter definitions you can edit. Concepts you already have are not shown.
        </p>
        <button
          type="button"
          onClick={() => setPicked(all ? new Set() : new Set(concepts.map((c) => c.title)))}
          className="shrink-0 text-xs text-primary hover:underline"
        >
          {all ? "Select none" : "Select all"}
        </button>
      </div>
      <ul className="grid grid-cols-1 gap-2">
        {concepts.map((c) => {
          const on = picked.has(c.title);
          return (
            <li key={c.title}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(c.title)}
                className="surface-inset flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:border-primary/40"
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 grid size-4 shrink-0 place-items-center rounded border transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40",
                  )}
                >
                  {on && <Check className="size-3" />}
                </span>
                <span className="grid min-w-0 gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{c.title}</span>
                    <TagChip label={c.category} color={categoryColor(c.category)} />
                  </span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{c.content}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </ModalForm>
  );
}

/** "Standard concepts": pick which ready-made ICT / price action concepts to add to the wiki. */
export function ImportConceptsDialog({
  open,
  onOpenChange,
  concepts,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  concepts: readonly StandardConcept[];
  onImport: (picked: StandardConcept[]) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={Download}
      title="Standard concepts"
      description={`${concepts.length} ready-made concepts to start your wiki.`}
    >
      {open && (
        <ImportForm
          concepts={concepts}
          onImport={(picked) => {
            onImport(picked);
            onOpenChange(false);
          }}
          onClose={() => onOpenChange(false)}
        />
      )}
    </ModalShell>
  );
}
