import { Target } from "lucide-react";
import { ModalShell } from "@/components/common/modal-shell";
import { StrategyForm } from "@/features/playbook/strategy-form";
import type { PlaybookStrategy, StrategyInput } from "@/types/playbook";

/**
 * Add or edit a strategy: one dialog for both (`strategy` = edit, null = add). Controlled: the page
 * owns `open` and keeps `strategy` while the dialog fades out.
 */
export function StrategyDialog({
  open,
  onOpenChange,
  strategy,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  strategy: PlaybookStrategy | null;
  onSave: (strategy: StrategyInput) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={Target}
      title={strategy ? "Edit strategy" : "Add strategy"}
      description="Name the strategy, add pictures of examples and write its entry steps."
    >
      <StrategyForm
        strategy={strategy}
        onSave={(input) => {
          onSave(input);
          onOpenChange(false);
        }}
        onCancel={() => onOpenChange(false)}
      />
    </ModalShell>
  );
}
