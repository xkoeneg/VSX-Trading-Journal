import { Library } from "lucide-react";
import { ModalShell } from "@/components/common/modal-shell";
import { WikiForm } from "@/features/wiki/wiki-form";
import { emptyWiki, wikiToInput } from "@/lib/wiki";
import type { WikiEntry, WikiInput } from "@/types/wiki";

/**
 * Add or edit a concept: one dialog for both (`entry` = edit, null = add in `category`). Controlled:
 * the page owns `open`. The form is its own component, so it starts fresh on every open.
 */
export function WikiDialog({
  open,
  onOpenChange,
  entry,
  category,
  entries,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: WikiEntry | null;
  category: string | undefined;
  entries: readonly WikiEntry[];
  onSave: (entry: WikiInput) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={Library}
      title={entry ? "Edit concept" : "Add concept"}
      description="Name the concept, add pictures of it and write the rules that define it."
    >
      {open && (
        <WikiForm
          key={entry?.id ?? "new"}
          initial={entry ? wikiToInput(entry) : emptyWiki(category)}
          editing={entry !== null}
          entries={entries}
          onSave={(e) => {
            onSave(e);
            onOpenChange(false);
          }}
          onClose={() => onOpenChange(false)}
        />
      )}
    </ModalShell>
  );
}
