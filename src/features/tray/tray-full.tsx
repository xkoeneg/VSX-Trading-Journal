import { ChevronLeft, ChevronRight, ClipboardPaste, Copy, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TradeScreenshot as ShotImage } from "@/features/trades/trade-screenshot";
import { formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { CHIP_LABELS, shortDate, tradeText } from "@/lib/tray";
import { cn } from "@/lib/utils";
import { TIMEFRAME_LABELS, TRADE_TIMEFRAMES } from "@/types/trading";
import type { Trade, TradeScreenshot, TradeTimeframe } from "@/types/trading";

/** One picture of the chart window: small round buttons on top, and an "are you sure?" layer. */
export function TrayShotTile({
  shot,
  label,
  confirming,
  onCopy,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  shot: TradeScreenshot;
  label: string;
  confirming: boolean;
  onCopy: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  return (
    <div className="group relative aspect-video overflow-hidden rounded-lg border bg-black">
      <ShotImage path={shot.path} alt={label} fit="contain" compact openable thumb />
      <div className={cn("absolute top-1 right-1 flex gap-1", confirming && "invisible")}>
        <button
          type="button"
          title="Copy to another trade"
          aria-label="Copy to another trade"
          onClick={onCopy}
          className="grid size-6 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
        >
          <Copy className="size-3" />
        </button>
        <button
          type="button"
          title="Delete this picture"
          aria-label="Delete this picture"
          onClick={onAskDelete}
          className="grid size-6 place-items-center rounded-full bg-black/70 text-white hover:bg-loss"
        >
          <Trash2 className="size-3" />
        </button>
      </div>
      {confirming && (
        <div
          role="group"
          aria-label="Confirm delete"
          className="absolute inset-0 z-10 grid place-content-center justify-items-center gap-1.5 bg-black/90 p-2 text-center backdrop-blur-sm"
        >
          <p className="text-[11px] leading-tight font-medium text-white">Delete this picture?</p>
          <div className="flex gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-xs"
              onClick={onCancelDelete}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="h-7 px-2.5 text-xs"
              onClick={onConfirmDelete}
            >
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export interface TrayFullProps {
  /** A short window: tighter spacing so more fits. */
  dense: boolean;
  /** The trades the picker lists (the "only without pictures" filter already applied). */
  pickList: readonly Trade[];
  /** Every trade, the places a picture can be copied to. */
  allTrades: readonly Trade[];
  trade: Trade | null;
  tradeId: string | null;
  accountName: string;
  previousId: string | null;
  nextId: string | null;
  onlyEmpty: boolean;
  timeframe: TradeTimeframe;
  counts: Record<TradeTimeframe, number>;
  pictures: readonly TradeScreenshot[];
  busy: boolean;
  onPickTrade: (id: string) => void;
  onOnlyEmpty: (on: boolean) => void;
  onTimeframe: (timeframe: TradeTimeframe) => void;
  onPaste: () => void;
  onDelete: (shot: TradeScreenshot) => void;
  onCopy: (
    shot: TradeScreenshot,
    toTradeId: string,
    toTimeframe: TradeTimeframe,
  ) => Promise<boolean>;
}

/**
 * The big card's body: trade picker and summary, timeframe chips and Paste, then the pictures.
 * One surface: the sections are only separated by a line. Every part follows the window's width
 * (4 chips a row, 8 when it is wide; as many picture columns as fit).
 */
export function TrayFull(props: TrayFullProps) {
  const { dense, trade, tradeId, timeframe, counts, pictures, busy } = props;
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [copying, setCopying] = useState<TradeScreenshot | null>(null);
  const [copyTradeId, setCopyTradeId] = useState("");
  const [copyTimeframe, setCopyTimeframe] = useState<TradeTimeframe>("result");

  const pad = dense ? "px-3 py-2" : "px-3 py-3";
  const gap = dense ? "gap-2" : "gap-3";

  async function confirmCopy() {
    if (!copying || copyTradeId === "") return;
    if (await props.onCopy(copying, copyTradeId, copyTimeframe)) setCopying(null);
  }

  return (
    <div className="min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain">
      <section className={cn("grid grid-cols-1", pad, gap)}>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            aria-label="Previous trade"
            title="Previous trade"
            disabled={props.previousId === null}
            onClick={() => props.previousId && props.onPickTrade(props.previousId)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Select name="tray-trade" value={tradeId ?? ""} onValueChange={props.onPickTrade}>
            <SelectTrigger className="min-w-0 flex-1">
              <SelectValue placeholder="Pick a trade" />
            </SelectTrigger>
            <SelectContent>
              {props.pickList.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {tradeText(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            aria-label="Next trade"
            title="Next trade"
            disabled={props.nextId === null}
            onClick={() => props.nextId && props.onPickTrade(props.nextId)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        {trade && (
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                #{trade.tradeNumber} {trade.symbol}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {[props.accountName, shortDate(trade.openedAt)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <span className={cn("num shrink-0 text-sm font-semibold", toneText(trade.pnl >= 0))}>
              {formatUsd(trade.pnl, { showSign: true })}
            </span>
          </div>
        )}
        <label className="flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">Only trades without pictures</span>
          <Switch
            name="tray-only-empty"
            checked={props.onlyEmpty}
            onCheckedChange={props.onOnlyEmpty}
          />
        </label>
      </section>

      <section className={cn("grid grid-cols-1", pad, gap)}>
        <div className="grid grid-cols-4 gap-1.5 min-[520px]:grid-cols-8">
          {TRADE_TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => props.onTimeframe(tf)}
              aria-pressed={tf === timeframe}
              title={TIMEFRAME_LABELS[tf]}
              className={cn(
                "grid justify-items-center rounded-lg border px-1 py-1.5 text-xs font-medium transition-colors",
                tf === timeframe
                  ? "border-primary bg-primary/10 text-primary"
                  : "bg-muted/50 text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="max-w-full truncate">{CHIP_LABELS[tf]}</span>
              <span className="num text-[10px] opacity-70">{counts[tf]}</span>
            </button>
          ))}
        </div>
        <Button
          type="button"
          size={dense ? "sm" : "default"}
          disabled={busy || tradeId === null}
          onClick={props.onPaste}
        >
          <ClipboardPaste className="size-4" />
          <span className="truncate">
            {busy ? "Saving…" : `Paste to ${TIMEFRAME_LABELS[timeframe]}`}
          </span>
        </Button>
      </section>

      <section className={cn("grid grid-cols-1", pad, gap)}>
        {pictures.length === 0 ? (
          <p className="px-2 py-2 text-center text-xs text-muted-foreground">
            No pictures here yet. In TradingView press Alt+S (or camera icon → Copy image), then
            Paste (or Ctrl+V).
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
            {pictures.map((shot, i) => (
              <TrayShotTile
                key={shot.id}
                shot={shot}
                label={`${TIMEFRAME_LABELS[timeframe]} picture ${i + 1}`}
                confirming={confirmingId === shot.id}
                onCopy={() => {
                  setConfirmingId(null);
                  setCopying(shot);
                  setCopyTradeId("");
                  setCopyTimeframe(shot.timeframe);
                }}
                onAskDelete={() => setConfirmingId(shot.id)}
                onCancelDelete={() => setConfirmingId(null)}
                onConfirmDelete={() => {
                  setConfirmingId(null);
                  props.onDelete(shot);
                }}
              />
            ))}
          </div>
        )}

        {copying && (
          <div className="surface-inset grid grid-cols-1 gap-2 rounded-lg p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold">Copy this picture to</p>
              <button
                type="button"
                aria-label="Cancel"
                title="Cancel"
                onClick={() => setCopying(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <Select name="tray-copy-trade" value={copyTradeId} onValueChange={setCopyTradeId}>
              <SelectTrigger>
                <SelectValue placeholder="Pick a trade" />
              </SelectTrigger>
              <SelectContent>
                {props.allTrades
                  .filter((t) => t.id !== copying.tradeId)
                  .map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {tradeText(t)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Select
              name="tray-copy-timeframe"
              value={copyTimeframe}
              onValueChange={(value) => setCopyTimeframe(value as TradeTimeframe)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRADE_TIMEFRAMES.map((tf) => (
                  <SelectItem key={tf} value={tf}>
                    {TIMEFRAME_LABELS[tf]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              disabled={busy || copyTradeId === ""}
              onClick={() => void confirmCopy()}
            >
              {busy ? "Copying…" : "Copy"}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
