import { Folder } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ColorSwatches } from "@/components/common/color-swatches";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Input } from "@/components/ui/input";
import type { JournalColor } from "@/types/trading";

function FolderForm({
  path,
  color,
  onSave,
  onClose,
}: {
  path: string;
  color: JournalColor;
  onSave: (name: string, color: JournalColor) => boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState(path);
  const [picked, setPicked] = useState<JournalColor>(color);
  const ready = name.trim() !== "";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    if (onSave(name, picked)) onClose();
    else toast.error("That name is already used, empty, or inside this folder");
  }

  return (
    <ModalForm
      onSubmit={submit}
      footer={<ModalActions onCancel={onClose} disabled={!ready} submit="Save changes" />}
    >
      <FormSection title="Folder">
        <FormField label="Name" htmlFor="folder-name">
          <Input
            id="folder-name"
            name="name"
            autoComplete="off"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Trading/Setups"
          />
        </FormField>
        <p className="-mt-1 text-xs text-muted-foreground">
          Use “/” to put it inside another folder. Its notes and sub-folders move with it.
        </p>
        <ColorSwatches value={picked} onChange={setPicked} />
      </FormSection>
    </ModalForm>
  );
}

/** Edit a folder: its name (a "/" nests it) and its colour. Controlled: the page owns which folder is open. */
export function FolderDialog({
  path,
  color,
  onOpenChange,
  onSave,
}: {
  path: string | null;
  color: JournalColor;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string, color: JournalColor) => boolean;
}) {
  return (
    <ModalShell
      open={path !== null}
      onOpenChange={onOpenChange}
      size="sm"
      icon={Folder}
      title="Edit folder"
      description="Rename it, nest it with “/” or change its colour."
    >
      {path !== null && (
        <FolderForm
          key={path}
          path={path}
          color={color}
          onSave={onSave}
          onClose={() => onOpenChange(false)}
        />
      )}
    </ModalShell>
  );
}
