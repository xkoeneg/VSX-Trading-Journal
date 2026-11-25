import { ConfirmDialog } from "@/components/common/confirm-dialog";

/** Asks before a choice is deleted from a pick-list. Pass the name to confirm, or null to stay closed. */
export function RemoveOptionDialog({
  name,
  onCancel,
  onConfirm,
}: {
  name: string | null;
  onCancel: () => void;
  onConfirm: (name: string) => void;
}) {
  return (
    <ConfirmDialog
      open={name !== null}
      onOpenChange={(open) => !open && onCancel()}
      title={`Delete “${name ?? ""}”?`}
      description="It leaves your list. Trades that already use it keep the name."
      onConfirm={() => name !== null && onConfirm(name)}
    />
  );
}
