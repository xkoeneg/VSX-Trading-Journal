import { ScrollText } from "lucide-react";
import { ModalShell } from "@/components/common/modal-shell";
import { RuleForm } from "@/features/playbook/rule-form";
import type { RuleDraft } from "@/lib/playbook";
import type { PlaybookItem, PlaybookPillar } from "@/types/playbook";

/**
 * Add or edit a rule: one dialog for both (`item` = edit, null = add under `pillarId`). Controlled:
 * the page owns `open` and keeps `item` while the dialog fades out.
 */
export function RuleDialog({
  open,
  onOpenChange,
  pillars,
  pillarId,
  item,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pillars: readonly PlaybookPillar[];
  pillarId: string;
  item: PlaybookItem | null;
  onSave: (draft: RuleDraft, id: string | null) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={ScrollText}
      title={item ? "Edit rule" : "Add rule"}
      description="Choose a pillar and severity, write the rule and pick how it looks."
    >
      <RuleForm
        pillars={pillars}
        pillarId={pillarId}
        item={item}
        onSave={onSave}
        onCancel={() => onOpenChange(false)}
      />
    </ModalShell>
  );
}
