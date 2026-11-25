import { useState } from "react";
import { toast } from "sonner";
import { Banknote } from "lucide-react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { DateTimePicker } from "@/components/common/date-time-picker";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Input } from "@/components/ui/input";
import { useAccountCycle } from "@/features/accounts/use-account-cycle";
import { formatUsd, toDateTimeLocal } from "@/lib/format";
import { parsePayoutForm } from "@/lib/payout-form";
import { useAccounts } from "@/providers/accounts-provider";
import type { Account, PayoutMode } from "@/types/account";

const MODE_OPTIONS: { value: PayoutMode; label: string }[] = [
  { value: "reset", label: "Reset to starting" },
  { value: "deduct", label: "Deduct only" },
];

/** Futures accounts keep their buffer after a payout; everything else (CFD, forex…) resets. */
const defaultMode = (account: Account): PayoutMode =>
  account.market === "Futures" ? "deduct" : "reset";

/**
 * Controlled dialog to record a payout on a Funded account: the amount received, and whether the
 * account resets to its starting balance (new cycle) or only has the payout deducted.
 */
export function RecordPayoutDialog({
  account,
  open,
  onOpenChange,
}: {
  /** The account being paid out. Keep passing it while the dialog fades out. */
  account: Account | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={Banknote}
      tone="profit"
      title="Record payout"
      description={`${account ? `${account.name}: ` : ""}log the payout you received. Amount 0 = reset only.`}
    >
      {/* Mounted only while open, so it starts fresh every time. */}
      {account && <PayoutForm account={account} onDone={() => onOpenChange(false)} />}
    </ModalShell>
  );
}

function PayoutForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const { addPayout } = useAccounts();
  const cycle = useAccountCycle(account);
  const [mode, setMode] = useState<PayoutMode>(defaultMode(account));
  const [paidAt, setPaidAt] = useState(() => toDateTimeLocal(new Date()));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const result = parsePayoutForm(account.id, {
      amount: text("amount"),
      mode,
      paidAt: text("paidAt"),
      note: text("note"),
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    addPayout(result.value);
    toast.success(
      mode === "reset"
        ? `"${account.name}" reset to ${formatUsd(account.startingBalance, { decimals: 2 })}`
        : `${formatUsd(result.value.amount, { decimals: 2 })} payout recorded`,
    );
    onDone();
  }

  return (
    <ModalForm onSubmit={submit} footer={<ModalActions onCancel={onDone} submit="Record payout" />}>
      {cycle.violated && (
        <p className="surface-inset p-3 text-xs text-muted-foreground">
          This account is violated, so a payout is unlikely. Use amount 0 to just reset it.
        </p>
      )}
      <FormSection title="Payout">
        <FormField
          label="Payout received ($)"
          htmlFor="payout-amount"
          hint="What actually landed in your wallet (after the profit split)."
        >
          <Input
            id="payout-amount"
            name="amount"
            type="number"
            step="any"
            min="0"
            placeholder="500"
          />
        </FormField>
        <FormField
          label="Then"
          hint={
            mode === "reset"
              ? `Balance goes back to ${formatUsd(account.startingBalance, { decimals: 2 })} and a new cycle starts. Old trades stay in Trade History.`
              : "The payout is subtracted from the balance. Your buffer stays."
          }
        >
          <SegmentedControl
            options={MODE_OPTIONS}
            value={mode}
            onChange={setMode}
            size="md"
            className="[&>button]:flex-1"
          />
        </FormField>
      </FormSection>
      <FormSection title="Details">
        <FormField label="Date & time" htmlFor="payout-date">
          <DateTimePicker id="payout-date" name="paidAt" value={paidAt} onChange={setPaidAt} />
        </FormField>
        <FormField label="Note (optional)" htmlFor="payout-note">
          <Input id="payout-note" name="note" placeholder="e.g. 1st payout" />
        </FormField>
      </FormSection>
    </ModalForm>
  );
}
