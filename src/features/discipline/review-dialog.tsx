import { Brain, ExternalLink, Pencil, Save } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ModalActions, ModalFooter } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Button } from "@/components/ui/button";
import { ReviewFields } from "@/features/discipline/review-form";
import { ReviewSnapshot } from "@/features/discipline/review-snapshot";
import { ReviewView } from "@/features/discipline/review-view";
import { useReviewDraft } from "@/features/discipline/use-review-draft";
import { OutcomePill } from "@/features/trades/outcome-pill";
import { SidePill } from "@/features/trades/side-pill";
import { tradeModalTone } from "@/features/trades/trade-modal-tone";
import { isReviewed } from "@/lib/discipline";
import { formatTradeDate } from "@/lib/format";
import { tradeOutcome } from "@/lib/trades";
import { cn } from "@/lib/utils";
import { useAccounts } from "@/providers/accounts-provider";
import { useTrades } from "@/providers/trades-provider";
import type { Trade } from "@/types/trading";

/** A pane's top row: a title on the left, one button on the right. Both panes use it, so they line up. */
function PaneHeading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <h3 className="font-semibold">{title}</h3>
      {action}
    </div>
  );
}

/**
 * The least height of the two panes (from `lg`, where they sit side by side). The read view and
 * the editor share it, so opening or leaving Edit never changes the size of the modal or of the
 * chart on the left.
 */
const PANES_HEIGHT = "lg:min-h-[40rem]";

/**
 * The two panes: the trade on the left, the review (read view or editor fields) on the right.
 * Each fills the full height, so both end on the same line (the chart on the left and the notes
 * box on the right take the free space). They only scroll, together, when the screen is too short.
 */
function Panes({
  trade,
  onClose,
  onOpenTrade,
  review,
}: {
  trade: Trade;
  onClose: () => void;
  onOpenTrade: ((trade: Trade) => void) | undefined;
  review: ReactNode;
}) {
  return (
    <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-2">
      <div className={cn("flex flex-col gap-4 p-5 max-lg:order-2", PANES_HEIGHT)}>
        <PaneHeading
          title="Trade"
          action={
            onOpenTrade !== undefined && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenTrade(trade);
                }}
              >
                <ExternalLink className="size-4" /> Open the full trade
              </Button>
            )
          }
        />
        <ReviewSnapshot t={trade} />
      </div>
      <div
        className={cn(
          "flex flex-col gap-4 p-5 max-lg:order-1 max-lg:border-b lg:border-l",
          PANES_HEIGHT,
        )}
      >
        {review}
      </div>
    </div>
  );
}

/** The editor: one form around both panes, with Cancel / Save across the whole modal. */
function ReviewEditor({
  trade,
  cancelLabel,
  onCancel,
  onSaved,
  onClose,
  onOpenTrade,
}: {
  trade: Trade;
  cancelLabel: string;
  onCancel: () => void;
  onSaved: () => void;
  onClose: () => void;
  onOpenTrade: ((trade: Trade) => void) | undefined;
}) {
  const draft = useReviewDraft(trade, onSaved);
  return (
    <form onSubmit={draft.save} className="flex min-h-0 flex-1 flex-col">
      <Panes
        trade={trade}
        onClose={onClose}
        onOpenTrade={onOpenTrade}
        review={
          <>
            <PaneHeading title="Psychology review" />
            <ReviewFields draft={draft} />
          </>
        }
      />
      <ModalFooter>
        <ModalActions
          onCancel={onCancel}
          cancelLabel={cancelLabel}
          disabled={!draft.ready}
          submit={
            <>
              <Save className="size-4" /> Save review
            </>
          }
        />
      </ModalFooter>
    </form>
  );
}

/**
 * Everything under the header. A trade that is already reviewed opens as a read view with an
 * "Edit review" button; a pending trade opens straight in the editor. Lives inside the dialog, so
 * it starts fresh each time the dialog opens.
 */
function ReviewBody({
  trade,
  onClose,
  onOpenTrade,
}: {
  trade: Trade;
  onClose: () => void;
  onOpenTrade: ((trade: Trade) => void) | undefined;
}) {
  const [wasPending] = useState(!isReviewed(trade));
  const [editing, setEditing] = useState(wasPending);
  const done = wasPending ? onClose : () => setEditing(false);
  if (editing) {
    return (
      <ReviewEditor
        trade={trade}
        cancelLabel={wasPending ? "Cancel" : "Cancel edit"}
        onCancel={done}
        onSaved={done}
        onClose={onClose}
        onOpenTrade={onOpenTrade}
      />
    );
  }
  return (
    <Panes
      trade={trade}
      onClose={onClose}
      onOpenTrade={onOpenTrade}
      review={
        <>
          <PaneHeading
            title="Psychology review"
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="size-4" /> Edit review
              </Button>
            }
          />
          <ReviewView trade={trade} />
        </>
      }
    />
  );
}

/**
 * "Discipline & Psychology Review", two panes: the trade on the left (chart, P&L, time, numbers)
 * and its review on the right. Saving marks a pending trade reviewed, so it leaves Pending Review
 * for the Rule Adherence Log. Controlled: the page owns `open` and the `trade` (kept while the
 * dialog fades out). It reads the trade again from the journal, so a saved edit shows at once.
 * `onOpenTrade` adds an "Open the full trade" button (the Trade History preview).
 */
export function ReviewDialog({
  open,
  onOpenChange,
  trade,
  onOpenTrade,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trade: Trade | null;
  onOpenTrade?: ((trade: Trade) => void) | undefined;
}) {
  const { accounts } = useAccounts();
  const { trades } = useTrades();
  const live = trade === null ? null : (trades.find((t) => t.id === trade.id) ?? trade);
  const account = accounts.find((a) => a.id === live?.accountId)?.name ?? "";
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      icon={Brain}
      tone={live ? tradeModalTone(live) : "primary"}
      eyebrow="Discipline & Psychology Review"
      title={live?.symbol ?? "Trade"}
      badges={
        live && (
          <>
            <SidePill side={live.side} />
            <OutcomePill outcome={tradeOutcome(live)} />
          </>
        )
      }
      description={
        live ? `${account} · #${live.tradeNumber} · ${formatTradeDate(live.openedAt)}` : "Review"
      }
      descriptionClassName="num truncate"
    >
      {live && (
        <ReviewBody trade={live} onClose={() => onOpenChange(false)} onOpenTrade={onOpenTrade} />
      )}
    </ModalShell>
  );
}
