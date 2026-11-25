import { useState } from "react";
import { toast } from "sonner";
import { Wallet } from "lucide-react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DailyDrawdownField } from "@/features/accounts/daily-drawdown-field";
import { parseAccountForm } from "@/lib/account-form";
import { useAccounts } from "@/providers/accounts-provider";
import {
  ACCOUNT_TYPES,
  DEFAULT_DAILY_RESET_HOUR,
  MARKETS,
  type Account,
  type AccountType,
} from "@/types/account";

const TYPE_OPTIONS = ACCOUNT_TYPES.map((t) => ({ value: t, label: t }));

/**
 * Controlled dialog to add an account (no `account`) or edit one (`account`) — open it from anywhere
 * (Accounts card, account selector, …).
 */
export function AccountDialog({
  account,
  open,
  onOpenChange,
}: {
  /** The account to edit. Leave it out to add a new one. */
  account?: Account | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const editing = account ?? null;
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={Wallet}
      title={editing ? "Edit account" : "Add account"}
      description={
        editing
          ? "Fix a typo or change the limits. Your trades stay as they are."
          : "Track a prop-firm challenge, funded or personal account."
      }
    >
      {/* Form is mounted only while open, so it starts fresh every time. */}
      <AccountForm account={editing} onDone={() => onOpenChange(false)} />
    </ModalShell>
  );
}

function AccountForm({ account, onDone }: { account: Account | null; onDone: () => void }) {
  const { addAccount, updateAccount } = useAccounts();
  const [type, setType] = useState<AccountType>(account?.type ?? "Eval");
  // Daily drawdown stays tucked away unless the account already uses it.
  const [dailyOpen, setDailyOpen] = useState(
    (account?.dailyLossLimit ?? null) !== null ||
      (account?.violated ?? false) ||
      (account?.trailingDrawdown ?? false),
  );
  const [trailing, setTrailing] = useState(account?.trailingDrawdown ?? false);
  const [violated, setViolated] = useState(account?.violated ?? false);
  const [dailyLimit, setDailyLimit] = useState(account?.dailyLossLimit?.toString() ?? "");
  const [dailyReset, setDailyReset] = useState(
    String(account?.dailyResetHour ?? DEFAULT_DAILY_RESET_HOUR),
  );

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();

    const result = parseAccountForm({
      name: text("name"),
      accountNumber: text("accountNumber"),
      firm: text("firm"),
      plan: text("plan"),
      type,
      market: text("market"),
      startingBalance: text("startingBalance"),
      liquidationLevel: text("liquidationLevel"),
      profitTarget: text("profitTarget"),
      dailyLossLimit: dailyLimit.trim(),
      dailyResetHour: dailyReset.trim(),
      violated,
      trailingDrawdown: trailing,
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    if (account) {
      updateAccount(account.id, result.value);
      toast.success(`Account "${result.value.name}" updated`);
    } else {
      const created = addAccount(result.value);
      toast.success(`Account "${created.name}" added`);
    }
    onDone();
  }

  return (
    <ModalForm
      onSubmit={submit}
      footer={<ModalActions onCancel={onDone} submit={account ? "Save changes" : "Add account"} />}
    >
      <FormSection title="Account">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Account name" htmlFor="account-name">
            <Input
              id="account-name"
              name="name"
              placeholder="Main"
              defaultValue={account?.name}
              required
            />
          </FormField>
          <FormField label="Account number (optional)" htmlFor="account-number">
            <Input
              id="account-number"
              name="accountNumber"
              placeholder="463215212"
              defaultValue={account?.accountNumber ?? undefined}
            />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Firm / broker" htmlFor="account-firm">
            <Input
              id="account-firm"
              name="firm"
              placeholder="FTMO, Apex, IBKR…"
              defaultValue={account?.firm}
              required
            />
          </FormField>
          <FormField label="Plan (optional)" htmlFor="account-plan">
            <Input
              id="account-plan"
              name="plan"
              placeholder="Step 2 Standard"
              defaultValue={account?.plan ?? undefined}
            />
          </FormField>
        </div>
        <FormField label="Account type">
          <SegmentedControl
            options={TYPE_OPTIONS}
            value={type}
            onChange={setType}
            size="md"
            className="[&>button]:flex-1"
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Market">
            <Select name="market" defaultValue={account?.market ?? "CFD"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MARKETS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Starting balance ($)" htmlFor="account-balance">
            <Input
              id="account-balance"
              name="startingBalance"
              type="number"
              step="any"
              min="0"
              placeholder="5000"
              defaultValue={account?.startingBalance}
              required
            />
          </FormField>
        </div>
      </FormSection>
      <FormSection title="Limits">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Liquidation level ($, optional)"
            htmlFor="account-liquidation"
            hint="The balance where the account is breached, e.g. 48000 on a 50000 account (not the 2000 drawdown). Powers the drawdown bar."
          >
            <Input
              id="account-liquidation"
              name="liquidationLevel"
              type="number"
              step="any"
              min="0"
              placeholder="4500"
              defaultValue={account?.liquidationLevel ?? undefined}
            />
          </FormField>
          <FormField
            label="Profit target ($, optional)"
            htmlFor="account-target"
            hint="The balance you want to reach, e.g. 110000 on a 100000 account. Powers the progress bar."
          >
            <Input
              id="account-target"
              name="profitTarget"
              type="number"
              step="any"
              min="0"
              placeholder="5500"
              defaultValue={account?.profitTarget ?? undefined}
            />
          </FormField>
        </div>
      </FormSection>
      <DailyDrawdownField
        open={dailyOpen}
        onOpenChange={setDailyOpen}
        limit={dailyLimit}
        onLimitChange={setDailyLimit}
        resetHour={dailyReset}
        onResetHourChange={setDailyReset}
        trailing={trailing}
        onTrailingChange={setTrailing}
        violated={account ? violated : undefined}
        onViolatedChange={account ? setViolated : undefined}
      />
    </ModalForm>
  );
}
