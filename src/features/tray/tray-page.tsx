import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { TrayFull } from "@/features/tray/tray-full";
import { TrayHeader } from "@/features/tray/tray-header";
import { TrayMini } from "@/features/tray/tray-mini";
import {
  MINI_SIZE,
  isDense,
  isMini,
  loadFullSize,
  saveFullSize,
  saveMini,
  setTraySize,
  useWindowHeight,
  wasMini,
} from "@/features/tray/tray-size";
import { announceScreenshotsSaved } from "@/features/tray/tray-sync";
import { loadSnapshot, pastedImages, readClipboard, tradingViewLink } from "@/lib/chart-paste";
import type { TradingViewLink } from "@/lib/chart-paste";
import { desktopInvoke, inTauri, useDesktopApp, useInTauri } from "@/lib/desktop";
import { makeThumbnail } from "@/lib/image-thumbnail";
import {
  downloadScreenshot,
  removeScreenshotsQuietly,
  uploadScreenshot,
} from "@/lib/supabase/storage";
import {
  nextPosition,
  pickerTrades,
  shortDate,
  shotsOfTimeframe,
  stepTimeframe,
  stepTradeId,
  timeframeCounts,
  tradeText,
} from "@/lib/tray";
import { cn } from "@/lib/utils";
import { useAccounts } from "@/providers/accounts-provider";
import { useUser } from "@/providers/auth-provider";
import { useTrades } from "@/providers/trades-provider";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import { TIMEFRAME_LABELS } from "@/types/trading";
import type { TradeScreenshot, TradeTimeframe } from "@/types/trading";

/**
 * The chart window of the Windows app, one round card: pick a trade, press Paste (or Ctrl+V) with
 * a TradingView picture (or its Alt+S link) on the clipboard, and it is saved to that trade's
 * timeframe. It stays open while you move to the next trade, and a picture can be copied to
 * another trade from here (deleting one asks first). The card can be made small (one timeframe at
 * a time: the button in the top strip, or just drag the window's edge short) and big again, and
 * it is resizable. It is not drawn in the browser on the website (it goes back to the journal).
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
  const [saved, setSaved] = useState(false);

  const windowHeight = useWindowHeight();
  const mini = isMini(windowHeight);
  const dense = isDense(windowHeight);

  // In the Windows app the window is see-through around the round card: nothing of the page may
  // paint behind it (the page's own background, and the frame's, are cleared here).
  useEffect(() => {
    if (!inApp) return;
    const html = document.documentElement;
    const before = [html.style.background, document.body.style.background];
    html.style.background = "transparent";
    document.body.style.background = "transparent";
    return () => {
      html.style.background = before[0] ?? "";
      document.body.style.background = before[1] ?? "";
    };
  }, [inApp]);

  // The window opens the way it was last used (small or big), and remembers it from now on.
  const [openedMini] = useState(wasMini);
  useEffect(() => {
    if (openedMini && !isMini(window.innerHeight)) {
      void setTraySize(MINI_SIZE).catch(() => undefined);
    }
  }, [openedMini]);
  useEffect(() => {
    saveMini(mini);
  }, [mini]);

  async function toggleSize() {
    try {
      if (mini) {
        await setTraySize(loadFullSize());
      } else {
        saveFullSize({ width: window.innerWidth, height: window.innerHeight });
        await setTraySize(MINI_SIZE);
      }
    } catch {
      toast.error("Couldn't resize the window.");
    }
  }

  // "Saved ✓" for a moment in the small card, where a toast would not fit.
  const savedTimer = useRef<number | undefined>(undefined);
  const flashSaved = useCallback(() => {
    setSaved(true);
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSaved(false), 1500);
  }, []);
  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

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
        flashSaved();
        return true;
      } catch {
        await removeScreenshotsQuietly(uploaded);
        toast.error("Couldn't upload the picture. Check your connection and the file size.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [shots, userId, flashSaved],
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

  function deletePicture(shot: TradeScreenshot) {
    shots.save([], [shot.id]);
    announceScreenshotsSaved();
  }

  async function copyPicture(
    shot: TradeScreenshot,
    toTradeId: string,
    toTimeframe: TradeTimeframe,
  ): Promise<boolean> {
    const target = trades.find((t) => t.id === toTradeId);
    if (!target) return false;
    setBusy(true);
    try {
      // A real copy of the file: a trade's pictures are deleted together with the trade.
      const file = await downloadScreenshot(shot.path);
      const ok = await addFiles([file], target.id, toTimeframe);
      if (ok) toast.success(`Copied to ${tradeText(target)} · ${TIMEFRAME_LABELS[toTimeframe]}`);
      return ok;
    } catch {
      toast.error("Couldn't copy that picture. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <TrayHeader
      title={mini && trade ? `#${trade.tradeNumber} ${trade.symbol}` : "VSX Charts"}
      {...(mini && trade ? { subtitle: shortDate(trade.openedAt) } : {})}
      inApp={inApp}
      mini={mini}
      onToggleSize={() => void toggleSize()}
    />
  );

  let body;
  if (trades.length === 0) {
    body = (
      <p className="grid flex-1 place-items-center p-6 text-center text-sm text-muted-foreground">
        No trades yet. Import or log a trade in the journal first.
      </p>
    );
  } else if (mini) {
    body = (
      <TrayMini
        timeframe={timeframe}
        count={counts[timeframe]}
        saved={saved}
        busy={busy}
        canPaste={tradeId !== null}
        onStep={(step) => setTimeframe((current) => stepTimeframe(current, step))}
        onPaste={() => void pasteClick()}
      />
    );
  } else {
    body = (
      <TrayFull
        dense={dense}
        pickList={list}
        allTrades={everyTrade}
        trade={trade}
        tradeId={tradeId}
        accountName={accountName}
        previousId={stepTradeId(list, tradeId, -1)}
        nextId={stepTradeId(list, tradeId, 1)}
        onlyEmpty={onlyEmpty}
        timeframe={timeframe}
        counts={counts}
        pictures={shotsOfTimeframe(tradeShots, timeframe)}
        busy={busy}
        onPickTrade={setWantedId}
        onOnlyEmpty={setOnlyEmpty}
        onTimeframe={setTimeframe}
        onPaste={() => void pasteClick()}
        onDelete={deletePicture}
        onCopy={copyPicture}
      />
    );
  }

  // In the app the window is see-through around the card (room for its shadow); in a browser
  // popup the card simply fills the window.
  return (
    <div className={cn("h-screen", inApp && "p-1.5 min-[400px]:p-2.5")}>
      <div
        className={cn(
          "app-backdrop flex h-full flex-col overflow-hidden bg-background",
          inApp && "rounded-2xl border shadow-xl",
        )}
      >
        {header}
        {body}
      </div>
    </div>
  );
}
