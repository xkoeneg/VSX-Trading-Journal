import { ListChecks, Plus } from "lucide-react";
import { useState } from "react";
import { FormSection } from "@/components/common/form-section";
import { ModalBody, ModalFooter } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlaybookRemoveDialog, type RemoveTarget } from "@/features/playbook/remove-dialog";
import type { ProtocolItem } from "@/types/playbook";

/** One line of the editor: the label is edited in place and saved when the field loses focus. */
function ItemRow({
  item,
  onRename,
  onRemove,
}: {
  item: ProtocolItem;
  onRename: (label: string) => void;
  onRemove: () => void;
}) {
  const [label, setLabel] = useState(item.label);
  const commit = () => {
    const next = label.trim();
    if (next === "") setLabel(item.label);
    else if (next !== item.label) onRename(next);
  };
  return (
    <li className="group/actions flex items-center gap-2">
      <Input
        name={`protocol-${item.id}`}
        aria-label="Protocol item"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
      <RowActions>
        <DeleteAction label={`Remove ${item.label}`} onClick={onRemove} />
      </RowActions>
    </li>
  );
}

/** Edit the pre-session protocol: rename items, add new ones, remove (asks first). */
export function ProtocolDialog({
  open,
  onOpenChange,
  items,
  onAdd,
  onRename,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly ProtocolItem[];
  onAdd: (label: string) => void;
  onRename: (id: string, label: string) => void;
  onRemove: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [removing, setRemoving] = useState<RemoveTarget | null>(null);
  const add = () => {
    if (draft.trim() === "") return;
    onAdd(draft);
    setDraft("");
  };
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={ListChecks}
      title="Edit protocol"
      description="Rename, add or remove the items you check before every session."
    >
      <ModalBody>
        <FormSection title="Items">
          <ul className="grid gap-2">
            {items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onRename={(label) => onRename(item.id, label)}
                onRemove={() =>
                  setRemoving({
                    kind: "protocol",
                    id: item.id,
                    title: item.label,
                  })
                }
              />
            ))}
          </ul>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <Input
              name="new-protocol-item"
              aria-label="New protocol item"
              autoComplete="off"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add an item, e.g. Checked the news"
            />
            <Button
              type="submit"
              variant="outline"
              className="shrink-0 bg-card"
              disabled={draft.trim() === ""}
            >
              <Plus className="size-4" /> Add
            </Button>
          </form>
        </FormSection>
      </ModalBody>
      <ModalFooter>
        <Button type="button" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      </ModalFooter>
      <PlaybookRemoveDialog
        target={removing}
        onCancel={() => setRemoving(null)}
        onConfirm={(target) => {
          onRemove(target.id);
          setRemoving(null);
        }}
      />
    </ModalShell>
  );
}
