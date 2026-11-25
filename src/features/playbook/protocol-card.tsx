import { Check, ListChecks, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProtocolDialog } from "@/features/playbook/protocol-dialog";
import { cn } from "@/lib/utils";
import { useProtocol } from "@/providers/use-protocol";

/**
 * The pre-session protocol: the checklist to go through before trading, with a progress bar and an
 * "X of Y ready" count. The ticks belong to today (tomorrow starts clean by itself), Reset clears
 * them early, and the list itself is the user's: Edit renames, adds and removes items.
 */
export function ProtocolCard({ className }: { className?: string | undefined }) {
  const protocol = useProtocol();
  const [editing, setEditing] = useState(false);
  const total = protocol.items.length;
  const ready = protocol.done.length;
  const complete = total > 0 && ready === total;

  return (
    <section className={cn("glass relative flex flex-col gap-4 overflow-hidden p-5", className)}>
      <header className="flex flex-wrap items-center gap-3">
        <span className="grid size-8 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
          <ListChecks className="size-4" />
        </span>
        <h2 className="text-sm font-semibold">Pre-session protocol</h2>
        {total > 0 && (
          <span
            className={cn(
              "num rounded-full border px-2 py-0.5 text-xs font-medium",
              complete
                ? "border-profit/30 bg-profit/15 text-profit"
                : "bg-muted text-muted-foreground",
            )}
          >
            {complete ? "Ready to trade" : `${ready} of ${total} ready`}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          {ready > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={protocol.reset}
            >
              <RotateCcw className="size-4" /> Reset
            </Button>
          )}
          {total > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-card"
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" /> Edit
            </Button>
          )}
        </div>
      </header>

      {total === 0 ? (
        <div className="surface-inset flex flex-wrap items-center justify-between gap-3 border-dashed p-4">
          <p className="text-sm text-muted-foreground">
            Set up the checks you go through before every session.
          </p>
          <div className="flex gap-2">
            <Button type="button" onClick={protocol.addStarterItems}>
              Use the basics
            </Button>
            <Button
              type="button"
              variant="outline"
              className="bg-card"
              onClick={() => setEditing(true)}
            >
              Add my own
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
                complete ? "bg-profit" : "bg-primary",
              )}
              style={{ width: `${(ready / total) * 100}%` }}
            />
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {protocol.items.map((item) => {
              const checked = protocol.done.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => protocol.toggle(item.id)}
                    className={cn(
                      "surface-inset flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors",
                      checked ? "border-profit/30 bg-profit/10" : "hover:border-foreground/25",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                        checked
                          ? "border-profit bg-profit text-background"
                          : "border-muted-foreground/40",
                      )}
                    >
                      {checked && <Check className="size-3" />}
                    </span>
                    <span className={cn(checked && "text-muted-foreground line-through")}>
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <ProtocolDialog
        open={editing}
        onOpenChange={setEditing}
        items={protocol.items}
        onAdd={protocol.addItem}
        onRename={protocol.renameItem}
        onRemove={protocol.removeItem}
      />
    </section>
  );
}
