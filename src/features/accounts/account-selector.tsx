import { useState, type ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { GlowDot } from "@/components/common/glow-dot";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AccountDialog } from "@/features/accounts/account-dialog";
import { useAccounts } from "@/providers/accounts-provider";

const ROW =
  "flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground";

/** One tickable choice. The ticked one shows a glowing dot instead of a check mark. */
function Choice({
  checked,
  onClick,
  children,
}: {
  checked: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={onClick} className={ROW}>
      {/* Fixed slot, so names line up whether or not the dot is showing. */}
      <span className="grid size-2 shrink-0 place-items-center">{checked && <GlowDot />}</span>
      <span className="truncate">{children}</span>
    </button>
  );
}

/** Thin line between groups of choices. */
function Divider() {
  return <div role="separator" className="-mx-1 my-1 h-px bg-muted" />;
}

/**
 * Global account filter in the top bar. Pick one or several accounts (the dropdown stays open).
 * "All accounts" alone has the dot while every account is shown; picking an account moves the dot
 * to it, and picking more adds more dots. Unticking the last one goes back to "All accounts".
 */
export function AccountSelector() {
  const { accounts, selectedAccountIds, allAccountsSelected, setSelectedAccountIds } =
    useAccounts();
  const [open, setOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  function toggle(id: string) {
    if (allAccountsSelected) {
      setSelectedAccountIds([id]); // from "all" to just this one
      return;
    }
    setSelectedAccountIds(
      selectedAccountIds.includes(id)
        ? selectedAccountIds.filter((x) => x !== id)
        : [...selectedAccountIds, id],
    );
  }

  const only =
    selectedAccountIds.length === 1
      ? accounts.find((a) => a.id === selectedAccountIds[0])
      : undefined;
  const label = allAccountsSelected
    ? "All accounts"
    : (only?.name ?? `${selectedAccountIds.length} accounts`);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Account filter"
            className="flex h-9 w-[200px] cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <span className="truncate">{label}</span>
            <ChevronDown className="size-4 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-1">
          <Choice checked={allAccountsSelected} onClick={() => setSelectedAccountIds([])}>
            All accounts
          </Choice>
          {accounts.length > 0 && <Divider />}
          {accounts.map((a) => (
            <Choice
              key={a.id}
              checked={!allAccountsSelected && selectedAccountIds.includes(a.id)}
              onClick={() => toggle(a.id)}
            >
              {a.name}
            </Choice>
          ))}
          <Divider />
          <button
            type="button"
            className={`${ROW} text-primary`}
            onClick={() => {
              setOpen(false);
              setAddOpen(true);
            }}
          >
            <Plus className="size-4" /> Add account
          </button>
        </PopoverContent>
      </Popover>
      <AccountDialog open={addOpen} onOpenChange={setAddOpen} />
    </>
  );
}
