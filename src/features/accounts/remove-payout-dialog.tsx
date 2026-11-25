import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { formatUsd } from "@/lib/format";
import { useAccounts } from "@/providers/accounts-provider";
import type { Payout } from "@/types/account";

/** Confirmation before deleting a payout. Controlled by the parent: pass the payout (or null to stay closed). */
export function RemovePayoutDialog({
  payout,
  onClose,
}: {
  payout: Payout | null;
  onClose: () => void;
}) {
  const { removePayout } = useAccounts();

  function confirm() {
    if (!payout) return;
    removePayout(payout.id);
    toast.success("Payout deleted");
    onClose();
  }

  return (
    <ConfirmDialog
      open={payout !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Delete this payout?"
      description={
        <>
          {payout && formatUsd(payout.amount, { decimals: 2 })}{" "}
          {payout?.mode === "reset"
            ? "was a reset: deleting it puts the account back in the cycle before it."
            : "was deducted from the balance: deleting it adds the amount back."}{" "}
          This can't be undone.
        </>
      }
      confirmLabel="Delete payout"
      onConfirm={confirm}
    />
  );
}
