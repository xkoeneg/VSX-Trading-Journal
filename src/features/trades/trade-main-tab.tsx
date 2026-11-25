import { useState } from "react";
import { DateTimePicker } from "@/components/common/date-time-picker";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { OptionalSection } from "@/components/common/optional-section";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SessionField } from "@/features/trades/session-field";
import { SymbolField } from "@/features/trades/symbol-field";
import { RulesToggle } from "@/features/trades/rules-toggle";
import type { TradeFormState } from "@/features/trades/use-trade-form-state";
import { formatR } from "@/lib/format";
import { tradeR } from "@/lib/trades";
import { cn } from "@/lib/utils";
import type { Account } from "@/types/account";
import { TRADE_SIDES, type Trade } from "@/types/trading";

const SIDE_OPTIONS = TRADE_SIDES.map((side) => ({
  value: side,
  label: side,
  activeClassName: side === "Long" ? "bg-profit/15 text-profit" : "bg-loss/15 text-loss",
}));

const number = (raw: string) => (raw.trim() === "" ? Number.NaN : Number(raw));

/** Tab 1: account, date, direction, symbol, P&L and risk (R:R follows), rules, and the optional prices. */
export function TradeMainTab({
  trade,
  state,
  accounts,
  defaultAccountId,
  nextNumberFor,
}: {
  trade: Trade | null;
  state: TradeFormState;
  accounts: Account[];
  defaultAccountId: string;
  nextNumberFor: (accountId: string) => number;
}) {
  const { values: v, set } = state;
  const hasPrices = trade
    ? [trade.entry, trade.exit, trade.stopLoss, trade.takeProfit, trade.size].some(
        (p) => p !== null,
      ) || trade.closedAt !== null
    : false;
  const [pricesOpen, setPricesOpen] = useState(hasPrices);
  // The `#` follows the chosen account (its next number) until the user types their own.
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [typedNumber, setTypedNumber] = useState<string | null>(null);
  const ownNumber = trade !== null && accountId === trade.accountId;
  const tradeNumber =
    typedNumber ?? String(ownNumber ? trade.tradeNumber : nextNumberFor(accountId));
  const r = tradeR({ pnl: number(v.pnl), risk: number(v.risk) });
  const price = (name: string, label: string, value: number | null | undefined) => (
    <FormField label={label}>
      <Input name={name} type="number" step="any" placeholder="0.00" defaultValue={value ?? ""} />
    </FormField>
  );

  return (
    <div className="grid gap-4">
      <FormSection title="Trade">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Account">
            <Select name="accountId" value={accountId} onValueChange={setAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Add an account first" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Date & time" htmlFor="trade-opened-at">
            <DateTimePicker
              id="trade-opened-at"
              name="openedAt"
              value={v.openedAt}
              onChange={(next) => set("openedAt", next)}
            />
          </FormField>
        </div>
        <FormField label="Direction">
          <SegmentedControl
            options={SIDE_OPTIONS}
            value={v.side}
            onChange={(side) => set("side", side)}
            size="md"
            className="[&>button]:flex-1"
          />
        </FormField>
        <div className="grid gap-3 sm:grid-cols-3">
          <SymbolField current={trade?.symbol} />
          <SessionField current={trade?.session} />
          <FormField label="Trade #" hint="Counted per account; you can change it.">
            <Input
              name="tradeNumber"
              type="number"
              step="1"
              min="1"
              value={tradeNumber}
              onChange={(e) => setTypedNumber(e.target.value)}
            />
          </FormField>
        </div>
      </FormSection>
      <FormSection title="Result">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="P&L ($)" htmlFor="trade-pnl">
            <Input
              id="trade-pnl"
              name="pnl"
              type="number"
              step="any"
              placeholder="0"
              value={v.pnl}
              onChange={(e) => set("pnl", e.target.value)}
            />
          </FormField>
          <FormField label="Risk ($)" htmlFor="trade-risk">
            <Input
              id="trade-risk"
              name="risk"
              type="number"
              step="any"
              min="0"
              placeholder="0"
              value={v.risk}
              onChange={(e) => set("risk", e.target.value)}
            />
          </FormField>
          <FormField label="R:R ratio" hint="P&L ÷ risk.">
            <div
              className={cn(
                "num flex h-9 items-center rounded-md border bg-muted/40 px-3 text-sm",
                r === null && "text-muted-foreground",
              )}
            >
              {r === null ? "--" : formatR(r)}
            </div>
          </FormField>
        </div>
      </FormSection>
      <FormSection title="Rules adherence">
        <RulesToggle value={v.rules} onChange={(rules) => set("rules", rules)} />
      </FormSection>
      <OptionalSection
        title="Entry, stop loss, take profit & close time"
        open={pricesOpen}
        onOpenChange={setPricesOpen}
        keepMounted
        contentClassName="sm:grid-cols-3"
      >
        {price("entry", "Entry", trade?.entry)}
        {price("stopLoss", "Stop loss", trade?.stopLoss)}
        {price("takeProfit", "Take profit", trade?.takeProfit)}
        {price("exit", "Exit", trade?.exit)}
        {price("size", "Size", trade?.size)}
        <FormField label="Closed at" htmlFor="trade-closed-at">
          <DateTimePicker
            id="trade-closed-at"
            name="closedAt"
            value={v.closedAt}
            onChange={(next) => set("closedAt", next)}
            placeholder="Not set"
          />
        </FormField>
      </OptionalSection>
    </div>
  );
}
