import { useState } from "react";
import { Plus } from "lucide-react";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { AccountDetail } from "@/features/accounts/account-detail";
import { AccountDialog } from "@/features/accounts/account-dialog";
import { AccountRow } from "@/features/accounts/account-row";
import { RecordPayoutDialog } from "@/features/accounts/record-payout-dialog";
import { RemoveAccountDialog } from "@/features/accounts/remove-account-dialog";
import { useAccounts } from "@/providers/accounts-provider";
import type { Account } from "@/types/account";

export function AccountsCard({ className }: { className?: string | undefined }) {
  const { accounts, visibleAccounts: visible, allAccountsSelected } = useAccounts();
  const [addOpen, setAddOpen] = useState(false);
  // The edit dialog keeps its last account while closing, so the form doesn't flip mid-fade.
  const [editing, setEditing] = useState<Account | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [removing, setRemoving] = useState<Account | null>(null);
  // Same idea for the payout dialog: keep the account while it fades out.
  const [paying, setPaying] = useState<Account | null>(null);
  const [payOpen, setPayOpen] = useState(false);

  function edit(account: Account) {
    setEditing(account);
    setEditOpen(true);
  }

  function pay(account: Account) {
    setPaying(account);
    setPayOpen(true);
  }

  const [only] = visible.length === 1 ? visible : [];

  return (
    <SectionCard
      title="Accounts"
      meta={
        allAccountsSelected
          ? `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`
          : `${visible.length} of ${accounts.length} accounts`
      }
      className={className}
      action={
        <Button size="sm" variant="outline" className="bg-card" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" /> Add account
        </Button>
      }
    >
      {only ? (
        // One account → roomy detail view that fills the card (no gap beside Recent Trades).
        <AccountDetail account={only} onEdit={edit} onRemove={setRemoving} onPayout={pay} />
      ) : visible.length > 1 ? (
        // Several → compact rows; spare height is shared between them (flex-1).
        <div className="flex flex-1 flex-col gap-2">
          {visible.map((a) => (
            <AccountRow
              key={a.id}
              account={a}
              onEdit={edit}
              onRemove={setRemoving}
              onPayout={pay}
              className="flex-1"
            />
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="surface-inset grid w-full flex-1 place-content-center justify-items-center gap-1 border-dashed p-8 text-center transition-colors hover:bg-muted/50"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
            <Plus className="size-5" />
          </span>
          <span className="text-sm font-medium">Add your first account</span>
          <span className="text-xs text-muted-foreground">
            Prop-firm challenge, funded or personal
          </span>
        </button>
      )}
      <AccountDialog open={addOpen} onOpenChange={setAddOpen} />
      <AccountDialog account={editing} open={editOpen} onOpenChange={setEditOpen} />
      <RecordPayoutDialog account={paying} open={payOpen} onOpenChange={setPayOpen} />
      <RemoveAccountDialog account={removing} onClose={() => setRemoving(null)} />
    </SectionCard>
  );
}
