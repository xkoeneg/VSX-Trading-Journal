import { useNavigate } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  Pin,
  PinOff,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { announceScreenshotsSaved } from "@/features/tray/tray-sync";
import { TradeScreenshot as ShotImage } from "@/features/trades/trade-screenshot";
import { loadSnapshot, pastedImages, readClipboard, tradingViewLink } from "@/lib/chart-paste";
import type { TradingViewLink } from "@/lib/chart-paste";
import { desktopInvoke, inTauri, useDesktopApp, useInTauri } from "@/lib/desktop";
import { formatUsd } from "@/lib/format";
import { makeThumbnail } from "@/lib/image-thumbnail";
import {
  downloadScreenshot,
  removeScreenshotsQuietly,
  uploadScreenshot,
} from "@/lib/supabase/storage";
import { toneText } from "@/lib/tone";
import {
  CHIP_LABELS,
  nextPosition,
  pickerTrades,
  shotsOfTimeframe,
  stepTradeId,
  timeframeCounts,
} from "@/lib/tray";
import { cn } from "@/lib/utils";
import { useAccounts } from "@/providers/accounts-provider";
import { useUser } from "@/providers/auth-provider";
import { useTrades } from "@/providers/trades-provider";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import { TIMEFRAME_LABELS, TRADE_TIMEFRAMES } from "@/types/trading";
import type { Trade, TradeScreenshot, TradeTimeframe } from "@/types/trading";

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const tradeText = (t: Trade) => `#${t.tradeNumber} · ${t.symbol} · ${shortDate(t.openedAt)}`;

/**
 * The small chart window of the Windows app: pick a trade, press Paste (or Ctrl+V) with a
 * TradingView picture on the clipboard, and it is saved to that trade's timeframe. It stays open
 * while you move to the next trade, and a picture can be copied to another trade from here.
 * It is not drawn in the browser on the website (it goes back to the journal).
 */
export function TrayPage() {
  const desktop = useDesktopApp();
  const navigate = useNavigate();
  useEffect(() => {
    if (desktop === "no") void navigate({ to: "/", replace: true });
  }, [desktop, navigate]);
  if (desktop !== "yes") return null;
  return <TrayBody />;
}

/**
 * The thin strip at the top of the chart window in the Windows app (the window has no title bar):
 * press and drag it to move the window, the pin turns "always on top" on or off, the cross closes.
 */
function TrayTitleBar() {
  const [pinned, setPinned] = useState(true);
  useEffect(() => {
    desktopInvoke<boolean>("window_is_pinned")
      .then(setPinned)
      .catch(() => undefined);
  }, []);

  async function togglePin() {
    try {
      await desktopInvoke("window_set_pinned", { pinned: !pinned });
      setPinned(!pinned);
    } catch {
      toast.error("Couldn't change always on top.");
    }
  }

  return (
    <div
      onMouseDown={(e) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
        void desktopInvoke("window_drag").catch(() => undefined);
      }}
      className="sticky top-0 z-10 flex h-9 shrink-0 cursor-grab items-center justify-between border-b bg-card/80 pr-1 pl-3 backdrop-blur select-none"
    >
      <span className="text-xs font-semibold tracking-wide text-muted-foreground">VSX Charts</span>
      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("size-7", pinned ? "text-primary" : "text-muted-foreground")}
          aria-pressed={pinned}
          aria-label="Always on top"
          title={
            pinned
              ? "Always on top: on (click to turn off)"
              : "Always on top: off (click to turn on)"
          }
          onClick={() => void togglePin()}
        >
          {pinned ? <Pin className="size-4" /> : <PinOff className="size-4" />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          aria-label="Close"
          title="Close (Ctrl+Alt+T opens it again)"
          onClick={() => void desktopInvoke("window_close").catch(() => undefined)}
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function TrayBody() {
  const inApp = useInTauri();
  const userId = useUser().id;
  const { trades } = useTrades();
  const { accounts } = useAccounts();
  const shots = useTradeScreenshots();

  // The trade named in the link (?trade=…) is the first one shown.
  const [wantedId, setWantedId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get("trade"),
  );
  const [onlyEmpty, setOnlyEmpty] = useState(false);
  const [timeframe, setTimeframe] = useState<TradeTimeframe>("result");
  const [busy, setBusy] = useState(false);
  const [copying, setCopying] = useState<TradeScreenshot | null>(null);
  const [copyTradeId, setCopyTradeId] = useState("");
  const [copyTimeframe, setCopyTimeframe] = useState<TradeTimeframe>("result");

  const everyTrade = useMemo(
    () => pickerTrades(trades, shots.byTrade, false, null),
    [trades, shots.byTrade],
  );
  const tradeId = trades.some((t) => t.id === wantedId) ? wantedId : (everyTrade[0]?.id ?? null);
  const list = useMemo(
    () => pickerTrades(trades, shots.byTrade, onlyEmpty, tradeId),
    [trades, shots.byTrade, onlyEmpty, tradeId],
  );
  const trade = trades.find((t) => t.id === tradeId) ?? null;
  const accountName = accounts.find((a) => a.id === trade?.accountId)?.name ?? "";
  const tradeShots = tradeId ? shots.byTrade.get(tradeId) : undefined;
  const counts = timeframeCounts(tradeShots);
  const here = shotsOfTimeframe(tradeShots, timeframe);
  const previous = stepTradeId(list, tradeId, -1);
  const next = stepTradeId(list, tradeId, 1);

  /** Uploads the pictures and saves them at the end of that trade's timeframe. */
  const addFiles = useCallback(
    async (files: File[], toTradeId: string, toTimeframe: TradeTimeframe): Promise<boolean> => {
      const first = nextPosition(shots.byTrade.get(toTradeId), toTimeframe);
      const uploaded: string[] = [];
      setBusy(true);
      try {
        const add: TradeScreenshot[] = [];
        for (const [i, file] of files.entries()) {
          const path = await uploadScreenshot(userId, file, await makeThumbnail(file));
          uploaded.push(path);
          add.push({
            id: crypto.randomUUID(),
            tradeId: toTradeId,
            timeframe: toTimeframe,
            path,
            position: first + i,
          });
        }
        shots.save(add, []);
        announceScreenshotsSaved();
        return true;
      } catch {
        await removeScreenshotsQuietly(uploaded);
        toast.error("Couldn't upload the picture. Check your connection and the file size.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [shots, userId],
  );

  /**
   * The picture behind a TradingView link (what Alt+S copies). The Windows app downloads it itself
   * (the website cannot read it: the browser's cross-site rule); a browser only tries.
   */
  const pictureFromLink = useCallback(async (link: TradingViewLink): Promise<File | null> => {
    if (inTauri()) {
      try {
        const bytes = await desktopInvoke<ArrayBuffer>("fetch_snapshot", { url: link.imageUrl });
        return new File([bytes], `${link.id}.png`, { type: "image/png" });
      } catch {
        // fall through to the browser's own try
      }
    }
    return loadSnapshot(link);
  }, []);

  /** Saves what is on the clipboard: pictures, or the picture behind a TradingView link. */
  const addFromClipboard = useCallback(
    async (images: File[], text: string, toTradeId: string, toTimeframe: TradeTimeframe) => {
      if (images.length > 0) {
        await addFiles(images, toTradeId, toTimeframe);
        return;
      }
      const link = tradingViewLink(text);
      if (!link) {
        toast.message("No picture on the clipboard", {
          description:
            "In TradingView press Alt+S, or use the camera icon → Copy image, then Paste here.",
        });
        return;
      }
      setBusy(true);
      const file = await pictureFromLink(link);
      setBusy(false);
      if (!file) {
        toast.error(
          "Couldn't download that TradingView snapshot. Use the camera icon → Copy image instead.",
        );
        return;
      }
      await addFiles([file], toTradeId, toTimeframe);
    },
    [addFiles, pictureFromLink],
  );

  // Ctrl+V anywhere in this window adds the pictures on the clipboard to the chosen timeframe.
  useEffect(() => {
    if (tradeId === null) return;
    const onPaste = (e: ClipboardEvent) => {
      const images = pastedImages(e.clipboardData);
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (images.length === 0 && !tradingViewLink(text)) return;
      e.preventDefault();
      void addFromClipboard(images, text, tradeId, timeframe);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [addFromClipboard, tradeId, timeframe]);

  async function pasteClick() {
    if (tradeId === null) return;
    try {
      const { images, text } = await readClipboard();
      await addFromClipboard(images, text, tradeId, timeframe);
    } catch {
      toast.error("Couldn't read the clipboard. Allow it when asked, or press Ctrl+V instead.");
    }
  }

  function remove(shot: TradeScreenshot) {
    shots.save([], [shot.id]);
    announceScreenshotsSaved();
  }

  function startCopy(shot: TradeScreenshot) {
    setCopying(shot);
    setCopyTradeId("");
    setCopyTimeframe(shot.timeframe);
  }

  async function confirmCopy() {
    const target = trades.find((t) => t.id === copyTradeId);
    if (!copying || !target) return;
    setBusy(true);
    try {
      // A real copy of the file: a trade's pictures are deleted together with the trade.
      const file = await downloadScreenshot(copying.path);
      if (await addFiles([file], target.id, copyTimeframe)) {
        toast.success(`Copied to ${tradeText(target)} · ${TIMEFRAME_LABELS[copyTimeframe]}`);
        setCopying(null);
      }
    } catch {
      toast.error("Couldn't copy that picture. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (trades.length === 0) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center text-sm text-muted-foreground">
        No trades yet. Import or log a trade in the journal first.
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {inApp && <TrayTitleBar />}
      <div className="mx-auto grid w-full max-w-md flex-1 grid-cols-1 content-start gap-3 p-3">
        <div className="glass grid grid-cols-1 gap-3 rounded-xl p-3">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              aria-label="Previous trade"
              title="Previous trade"
              disabled={previous === null}
              onClick={() => setWantedId(previous)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Select name="tray-trade" value={tradeId ?? ""} onValueChange={setWantedId}>
              <SelectTrigger className="min-w-0 flex-1">
                <SelectValue placeholder="Pick a trade" />
              </SelectTrigger>
              <SelectContent>
                {list.map((t) => (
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
              disabled={next === null}
              onClick={() => setWantedId(next)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>Only trades without pictures</span>
            <Switch name="tray-only-empty" checked={onlyEmpty} onCheckedChange={setOnlyEmpty} />
          </label>
          {trade && (
            <div className="surface-inset flex items-center justify-between gap-3 rounded-lg p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  #{trade.tradeNumber} {trade.symbol}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {[accountName, shortDate(trade.openedAt)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className={cn("num text-sm font-semibold", toneText(trade.pnl >= 0))}>
                {formatUsd(trade.pnl, { showSign: true })}
              </span>
            </div>
          )}
        </div>

        <div className="glass grid grid-cols-1 gap-3 rounded-xl p-3">
          <div className="grid grid-cols-4 gap-1.5">
            {TRADE_TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                aria-pressed={tf === timeframe}
                title={TIMEFRAME_LABELS[tf]}
                className={cn(
                  "grid justify-items-center rounded-md border px-1 py-1.5 text-xs font-medium transition-colors",
                  tf === timeframe
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-muted/50 text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{CHIP_LABELS[tf]}</span>
                <span className="num text-[10px] opacity-70">{counts[tf]}</span>
              </button>
            ))}
          </div>

          <Button
            type="button"
            disabled={busy || tradeId === null}
            onClick={() => void pasteClick()}
          >
            <ClipboardPaste className="size-4" />
            {busy ? "Saving…" : `Paste to ${TIMEFRAME_LABELS[timeframe]}`}
          </Button>

          {here.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">
              No pictures here yet. In TradingView press Alt+S (or camera icon → Copy image), then
              Paste (or Ctrl+V).
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {here.map((shot, i) => (
                <div
                  key={shot.id}
                  className="group relative aspect-video overflow-hidden rounded-md border bg-black"
                >
                  <ShotImage
                    path={shot.path}
                    alt={`${TIMEFRAME_LABELS[timeframe]} picture ${i + 1}`}
                    fit="contain"
                    compact
                    openable
                    thumb
                  />
                  <div className="absolute top-1 right-1 flex gap-1">
                    <button
                      type="button"
                      title="Copy to another trade"
                      aria-label="Copy to another trade"
                      onClick={() => startCopy(shot)}
                      className="grid size-6 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
                    >
                      <Copy className="size-3" />
                    </button>
                    <button
                      type="button"
                      title="Remove this picture"
                      aria-label="Remove this picture"
                      onClick={() => remove(shot)}
                      className="grid size-6 place-items-center rounded-full bg-black/70 text-white hover:bg-loss"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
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
                  {everyTrade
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
        </div>
      </div>
    </div>
  );
}
