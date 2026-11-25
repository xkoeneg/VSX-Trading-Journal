import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { formatTradeDate } from "@/lib/format";
import { useTrades } from "@/providers/trades-provider";
import type { Trade } from "@/types/trading";

/**
 * Confirmation before deleting trades (one from the detail sheet, or many from select mode).
 * Controlled by the parent: pass the trades to delete (or null to keep it closed).
 */
export function DeleteTradesDialog({
  trades,
  onClose,
  onDeleted,
}: {
  trades: Trade[] | null;
  onClose: () => void;
  /** Runs after the trades are gone (close the sheet, leave select mode, …). */
  onDeleted?: (() => void) | undefined;
}) {
  const { removeTrades } = useTrades();
  // Keep the last list so the text doesn't go blank while the dialog fades out.
  const [last, setLast] = useState<Trade[]>([]);
  if (trades !== null && trades !== last) setLast(trades);
  const list = trades ?? last;
  const [only] = list;

  function confirm() {
    if (trades === null) return;
    // TODO(supabase): delete these rows in the database.
    removeTrades(trades.map((t) => t.id));
    toast.success(trades.length === 1 ? "Trade deleted" : `${trades.length} trades deleted`);
    onDeleted?.();
    onClose();
  }

  return (
    <ConfirmDialog
      open={trades !== null}
      onOpenChange={(open) => !open && onClose()}
      title={list.length === 1 ? "Delete this trade?" : `Delete ${list.length} trades?`}
      description={
        <>
          {list.length === 1 && only ? (
            <>
              <span className="font-medium text-foreground">
                {only.symbol} {only.side}
              </span>{" "}
              from {formatTradeDate(only.openedAt)}
            </>
          ) : (
            "These trades"
          )}{" "}
          will be removed from your journal, and your account balances and stats will update. This
          can't be undone.
        </>
      }
      confirmLabel={list.length === 1 ? "Delete trade" : `Delete ${list.length} trades`}
      onConfirm={confirm}
    />
  );
}
