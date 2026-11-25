import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useAccounts } from "@/providers/accounts-provider";
import type { Account } from "@/types/account";

/**
 * Confirmation before removing an account. Controlled by the parent:
 * pass the account to remove (or null to keep it closed).
 */
export function RemoveAccountDialog({
  account,
  onClose,
}: {
  account: Account | null;
  onClose: () => void;
}) {
  const { removeAccount } = useAccounts();

  function confirm() {
    if (!account) return;
    // TODO(supabase): delete the account (and decide what happens to its trades) in the database.
    removeAccount(account.id);
    toast.success(`Account "${account.name}" removed`);
    onClose();
  }

  return (
    <ConfirmDialog
      open={account !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Remove this account?"
      description={
        <>
          <span className="font-medium text-foreground">{account?.name}</span> will be removed from
          your journal, along with its balance and drawdown settings. This can't be undone.
        </>
      }
      confirmLabel="Remove account"
      onConfirm={confirm}
    />
  );
}
