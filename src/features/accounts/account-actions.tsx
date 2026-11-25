import { Banknote } from "lucide-react";
import { DeleteAction, EditAction, RowAction, RowActions } from "@/components/common/row-actions";
import type { Account } from "@/types/account";

/**
 * The actions of an account row: record payout (banknote, Funded only), edit (pencil) and remove
 * (trash). They show on hover, like every row's actions (see `RowActions`); the row needs the
 * class `group/actions`. They only ask: the parent opens the edit dialog / the remove confirmation.
 */
export function AccountActions({
  account,
  onEdit,
  onRemove,
  onPayout,
}: {
  account: Account;
  onEdit?: ((account: Account) => void) | undefined;
  onRemove?: ((account: Account) => void) | undefined;
  /** Funded accounts: shows a "record payout" (banknote) button. */
  onPayout?: ((account: Account) => void) | undefined;
}) {
  return (
    <RowActions>
      {onPayout && (
        <RowAction
          icon={Banknote}
          tone="profit"
          label={`Record payout for ${account.name}`}
          title="Record payout"
          onClick={() => onPayout(account)}
        />
      )}
      {onEdit && (
        <EditAction
          label={`Edit ${account.name}`}
          title="Edit account"
          onClick={() => onEdit(account)}
        />
      )}
      {onRemove && (
        <DeleteAction
          label={`Remove ${account.name}`}
          title="Remove account"
          onClick={() => onRemove(account)}
        />
      )}
    </RowActions>
  );
}
