import { AppWindow, PanelRight, TrendingUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ModalHeader } from "@/components/common/modal-header";
import { ModalBody } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { OutcomePill } from "@/features/trades/outcome-pill";
import { SidePill } from "@/features/trades/side-pill";
import { PnlBanner, TimeRow } from "@/features/trades/trade-preview-stats";
import { ViewerShot } from "@/features/viewer/viewer-shot";
import { formatR, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { viewerAsTrade } from "@/lib/viewer";
import type { ViewerTrade } from "@/types/share";

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="surface-inset min-w-0 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="num mt-0.5 truncate text-sm font-medium">{children}</p>
    </div>
  );
}

/** The big result, tinted by how the trade went: the journal's own banner for an investor. */
function ResultBanner({ t }: { t: ViewerTrade }) {
  if (t.pnl !== null) return <PnlBanner t={viewerAsTrade(t, true)} />;
  const tint =
    t.outcome === "BE"
      ? "border-border bg-muted/40 text-muted-foreground"
      : t.outcome === "Win"
        ? "border-profit/30 bg-profit/10"
        : "border-loss/30 bg-loss/10";
  return (
    <div className={cn("flex items-center justify-center gap-3 rounded-xl border p-4", tint)}>
      <span className="text-sm text-muted-foreground">Result</span>
      <span
        className={cn(
          "num text-3xl font-semibold",
          t.outcome !== "BE" && toneText(t.outcome === "Win"),
        )}
      >
        {t.r === null ? t.outcome : formatR(t.r)}
      </span>
    </div>
  );
}

/**
 * What a viewer may see of one trade: its Execution/Result picture (when it has one), the result,
 * when it started and ended, and a few numbers. Nothing written about the trade: no session, setups,
 * rules, other chart pictures, confluences, mistakes, notes, lessons or emotions. The viewer is
 * never sent them.
 */
function ViewerPreviewBody({ t }: { t: ViewerTrade }) {
  const full = viewerAsTrade(t, t.pnl !== null);
  const dash = "—";
  return (
    <div className="@container space-y-4 p-5">
      {t.shot !== null && <ViewerShot path={t.shot} alt={`${t.symbol} execution chart`} />}
      <ResultBanner t={t} />
      <TimeRow t={full} />
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
        <Tile label="Result">{t.r === null ? dash : formatR(t.r)}</Tile>
        {t.risk !== null && <Tile label="Risk">{formatUsd(t.risk, { decimals: 2 })}</Tile>}
        <Tile label="Trade #">{t.tradeNumber}</Tile>
      </div>
    </div>
  );
}

function Preview({ t, open, onClose }: { t: ViewerTrade; open: boolean; onClose: () => void }) {
  // Centre or side panel, like the journal's preview (here it is not remembered between visits).
  const [mode, setMode] = useState<"center" | "side">("center");
  const onOpenChange = (next: boolean) => !next && onClose();
  const toggle =
    mode === "center"
      ? { next: "side" as const, label: "Open as side panel", Icon: PanelRight }
      : { next: "center" as const, label: "Open in the center", Icon: AppWindow };

  const header = {
    icon: TrendingUp,
    tone:
      t.outcome === "Win"
        ? ("profit" as const)
        : t.outcome === "Loss"
          ? ("loss" as const)
          : ("neutral" as const),
    title: t.symbol,
    badges: (
      <>
        <SidePill side={t.side} />
        <OutcomePill outcome={t.outcome} />
      </>
    ),
    description: `${t.account !== null ? `${t.account} · ` : ""}#${t.tradeNumber} · ${formatTradeDate(t.openedAt)}`,
    descriptionClassName: "num truncate",
    actions: (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="hidden size-8 text-muted-foreground hover:text-foreground sm:inline-flex"
        aria-label={toggle.label}
        title={toggle.label}
        onClick={() => setMode(toggle.next)}
      >
        <toggle.Icon className="size-4" />
      </Button>
    ),
  };
  const body = (
    <ModalBody className="p-0">
      <ViewerPreviewBody t={t} />
    </ModalBody>
  );

  return mode === "side" ? (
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
  );
}

/** The read-only trade preview. Controlled: `trade` null = closed. */
export function ViewerTradePreview({
  trade,
  onClose,
}: {
  trade: ViewerTrade | null;
  onClose: () => void;
}) {
  // Keep the last trade so the content doesn't vanish while the preview animates out.
  const [last, setLast] = useState<ViewerTrade | null>(null);
  if (trade !== null && trade !== last) setLast(trade);
  const t = trade ?? last;
  if (t === null) return null;
  return <Preview t={t} open={trade !== null} onClose={onClose} />;
}
