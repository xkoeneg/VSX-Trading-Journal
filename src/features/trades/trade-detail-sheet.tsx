import { TrendingUp } from "lucide-react";
import { useState } from "react";
import { ModalHeader } from "@/components/common/modal-header";
import { ModalBody } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ChartsOverview } from "@/features/trades/charts-overview";
import { OutcomePill } from "@/features/trades/outcome-pill";
import { SidePill } from "@/features/trades/side-pill";
import { tradeModalTone } from "@/features/trades/trade-modal-tone";
import { PreviewActions } from "@/features/trades/trade-preview-header";
import { TradePreviewBody } from "@/features/trades/trade-preview-body";
import { usePreviewMode } from "@/features/trades/use-preview-mode";
import { formatTradeDate } from "@/lib/format";
import { tradeOutcome } from "@/lib/trades";
import { useAccounts } from "@/providers/accounts-provider";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import type { Trade } from "@/types/trading";

function TradePreview({
  t,
  open,
  onClose,
  onEdit,
  onDelete,
}: {
  t: Trade;
  open: boolean;
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  onDelete: (trade: Trade) => void;
}) {
  const [mode, setMode] = usePreviewMode();
  const { accounts } = useAccounts();
  const byTrade = useTradeScreenshots().byTrade;
  const [board, setBoard] = useState(false);
  const shots = byTrade.get(t.id) ?? [];
  const account = accounts.find((a) => a.id === t.accountId)?.name ?? "—";
  const onOpenChange = (next: boolean) => !next && onClose();

  // The same header in both frames: the centre modal and the side panel.
  const header = {
    icon: TrendingUp,
    tone: tradeModalTone(t),
    title: t.symbol,
    badges: (
      <>
        <SidePill side={t.side} />
        <OutcomePill outcome={tradeOutcome(t)} />
      </>
    ),
    description: `${account} · #${t.tradeNumber} · ${formatTradeDate(t.openedAt)}`,
    descriptionClassName: "num truncate",
    actions: (
      <PreviewActions
        mode={mode}
        onMode={setMode}
        onExpand={shots.length > 0 ? () => setBoard(true) : null}
        onEdit={() => onEdit(t)}
        onDelete={() => onDelete(t)}
      />
    ),
  };
  const body = (
    <ModalBody className="p-0">
      <TradePreviewBody t={t} />
    </ModalBody>
  );

  return (
    <>
      {mode === "side" ? (
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl [&>button.absolute]:hidden">
            <ModalHeader
              {...header}
              onClose={onClose}
              Title={SheetTitle}
              Description={SheetDescription}
            />
            {body}
          </SheetContent>
        </Sheet>
      ) : (
        <ModalShell open={open} onOpenChange={onOpenChange} size="xl" {...header}>
          {body}
        </ModalShell>
      )}
      <ChartsOverview shots={shots} symbol={t.symbol} open={board} onOpenChange={setBoard} />
    </>
  );
}

/**
 * The preview of one trade. Opens in the middle of the screen or as a side panel (the button in
 * its header switches, and the choice is remembered). Controlled: `trade` null = closed.
 */
export function TradeDetailSheet({
  trade,
  onClose,
  onEdit,
  onDelete,
}: {
  trade: Trade | null;
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  onDelete: (trade: Trade) => void;
}) {
  // Keep the last trade so the content doesn't vanish while the preview animates out.
  const [last, setLast] = useState<Trade | null>(null);
  if (trade !== null && trade !== last) setLast(trade);
  const t = trade ?? last;
  if (t === null) return null;
  return (
    <TradePreview
      t={t}
      open={trade !== null}
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}
