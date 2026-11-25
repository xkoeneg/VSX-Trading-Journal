import { useState } from "react";
import { Layers } from "lucide-react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Input } from "@/components/ui/input";
import { AccentTile } from "@/components/common/accent-tile";
import { ColorSwatches, IconGrid } from "@/components/common/icon-picker";
import type { PillarInput, PlaybookPillar } from "@/types/playbook";
import type { JournalColor } from "@/types/trading";

function PillarForm({
  pillar,
  onSave,
  onCancel,
}: {
  pillar: PlaybookPillar | null;
  onSave: (input: PillarInput, id: string | null) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(pillar?.name ?? "");
  const [color, setColor] = useState<JournalColor>(pillar?.color ?? "green");
  const [icon, setIcon] = useState(pillar?.icon ?? "Layers");
  const ready = name.trim() !== "";

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ready) onSave({ name, color, icon }, pillar?.id ?? null);
  }

  return (
    <ModalForm
      onSubmit={submit}
      footer={
        <ModalActions
          onCancel={onCancel}
          disabled={!ready}
          submit={pillar ? "Save changes" : "Add pillar"}
        />
      }
    >
      <FormSection title="Pillar">
        <div className="flex items-center gap-3">
          <AccentTile size="lg" color={color} value={icon} />
          <span className="truncate font-semibold tracking-tight">
            {name.trim() || "New pillar"}
          </span>
        </div>
        <FormField label="Name" htmlFor="pillar-name">
          <Input
            id="pillar-name"
            name="name"
            autoComplete="off"
            autoFocus={pillar === null}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Capital & Execution"
          />
        </FormField>
      </FormSection>
      <FormSection title="Look">
        <FormField label="Colour">
          <ColorSwatches value={color} onChange={setColor} />
        </FormField>
        <FormField label="Icon">
          <IconGrid value={icon} color={color} onChange={setIcon} />
        </FormField>
      </FormSection>
    </ModalForm>
  );
}

/** Add or edit a pillar (`pillar` = edit, null = add): its name, colour and icon. */
export function PillarDialog({
  open,
  onOpenChange,
  pillar,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pillar: PlaybookPillar | null;
  onSave: (input: PillarInput, id: string | null) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={Layers}
      title={pillar ? "Edit pillar" : "Add pillar"}
      description="Give the pillar a name, a colour and an icon."
    >
      <PillarForm pillar={pillar} onSave={onSave} onCancel={() => onOpenChange(false)} />
    </ModalShell>
  );
}
