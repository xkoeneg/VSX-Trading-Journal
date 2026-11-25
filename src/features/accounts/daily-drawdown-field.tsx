import { FormField } from "@/components/common/form-field";
import { OptionalSection } from "@/components/common/optional-section";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

/**
 * Hidden-by-default "Daily drawdown & rules (optional)" section of the account form, so the dialog stays clean.
 * Its values live in the parent (the panel unmounts while closed, which would otherwise drop them).
 */
export function DailyDrawdownField({
  open,
  onOpenChange,
  limit,
  onLimitChange,
  resetHour,
  onResetHourChange,
  trailing,
  onTrailingChange,
  violated,
  onViolatedChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  limit: string;
  onLimitChange: (value: string) => void;
  resetHour: string;
  onResetHourChange: (value: string) => void;
  trailing: boolean;
  onTrailingChange: (value: boolean) => void;
  /** Manual "violated" flag. Only passed when editing an existing account. */
  violated?: boolean | undefined;
  onViolatedChange?: ((value: boolean) => void) | undefined;
}) {
  return (
    <OptionalSection
      title="Daily drawdown & rules"
      open={open}
      onOpenChange={onOpenChange}
      status={limit.trim() !== "" || violated || trailing ? "On" : undefined}
      contentClassName="items-start sm:grid-cols-2"
    >
      <FormField
        label="Daily loss limit ($)"
        htmlFor="account-daily-limit"
        hint="Lose this much in one day and the account is liquidated. Closed trades only."
      >
        <Input
          id="account-daily-limit"
          name="dailyLossLimit"
          type="number"
          step="any"
          min="0"
          placeholder="250"
          value={limit}
          onChange={(e) => onLimitChange(e.target.value)}
        />
      </FormField>
      <FormField
        label="Day resets at (PH hour, 0–23)"
        htmlFor="account-daily-reset"
        hint="5 = 5:00 AM Philippine time."
      >
        <Input
          id="account-daily-reset"
          name="dailyResetHour"
          type="number"
          step="1"
          min="0"
          max="23"
          placeholder="5"
          value={resetHour}
          onChange={(e) => onResetHourChange(e.target.value)}
        />
      </FormField>
      <label className="flex items-center justify-between gap-3 text-sm sm:col-span-2">
        <span>
          Trailing drawdown
          <span className="block text-[11px] text-muted-foreground">
            The liquidation level follows your best end-of-day balance and stops at the starting
            balance (futures). Needs a liquidation level.
          </span>
        </span>
        <Switch name="trailingDrawdown" checked={trailing} onCheckedChange={onTrailingChange} />
      </label>
      {onViolatedChange && (
        <label className="flex items-center justify-between gap-3 text-sm sm:col-span-2">
          <span>
            Mark as violated
            <span className="block text-[11px] text-muted-foreground">
              For rule breaks the app can't see. Cleared by a reset payout.
            </span>
          </span>
          <Switch name="violated" checked={violated ?? false} onCheckedChange={onViolatedChange} />
        </label>
      )}
    </OptionalSection>
  );
}
