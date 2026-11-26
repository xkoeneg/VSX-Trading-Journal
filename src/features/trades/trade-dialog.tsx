import { useState } from "react";
import { toast } from "sonner";
import { PictureInPicture2, TrendingUp } from "lucide-react";
import { HeaderAction } from "@/components/common/header-actions";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { notifyDailyLoss } from "@/features/trades/daily-loss-toast";
import { TradeChartsTab } from "@/features/trades/trade-charts-tab";
import { TradeFormFields } from "@/features/trades/trade-form-fields";
import { useScreenshotDraft } from "@/features/trades/use-screenshot-draft";
import { useTradeFormState } from "@/features/trades/use-trade-form-state";
import { cycleStartOf, dailyLossAlert } from "@/lib/account";
import { pastedImages, tradingViewLink } from "@/lib/chart-paste";
import { makeThumbnail } from "@/lib/image-thumbnail";
import { removeScreenshotsQuietly, uploadScreenshot } from "@/lib/supabase/storage";
import { openTrayWindow, useDesktopApp } from "@/lib/desktop";
import { parseTradeForm } from "@/lib/trade-form";
import { nextTradeNumber } from "@/lib/trades";
import { useAccounts } from "@/providers/accounts-provider";
import { useUser } from "@/providers/auth-provider";
import { useTrades } from "@/providers/trades-provider";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import type { Trade, TradeScreenshot } from "@/types/trading";

const NO_SHOTS: TradeScreenshot[] = [];

/** The form itself. It lives inside the modal, so it starts fresh every time the dialog opens. */
function TradeForm({ trade, onClose }: { trade: Trade | null; onClose: () => void }) {
  const { accounts, visibleAccounts, payouts } = useAccounts();
  const { trades, addTrade, updateTrade } = useTrades();
  const userId = useUser().id;
  const shots = useTradeScreenshots();
  const draft = useScreenshotDraft(
    (trade && shots.byTrade.get(trade.id)) || NO_SHOTS,
    trade?.chartNotes,
  );
  const state = useTradeFormState(trade);
  const { side } = state.values;
  const [saving, setSaving] = useState(false);
  const defaultAccountId = trade?.accountId ?? visibleAccounts[0]?.id ?? "";

  /**
   * Ctrl+V with pictures on the clipboard adds them to the active timeframe. A pasted TradingView
   * link (Alt+S) is turned into its picture when possible. Text typed into a field pastes as usual.
   */
  function paste(e: React.ClipboardEvent<HTMLFormElement>) {
    const images = pastedImages(e.clipboardData);
    if (images.length > 0) {
      e.preventDefault();
      draft.add(draft.active, images);
      return;
    }
    const inField =
      e.target instanceof HTMLElement && e.target.matches("input, textarea, [contenteditable]");
    const link = inField ? null : tradingViewLink(e.clipboardData.getData("text/plain"));
    if (link === null) return;
    e.preventDefault();
    void draft.addLink(draft.active, link);
  }

  /** Uploads the new pictures; on failure the ones already uploaded are cleaned up. */
  async function uploadPending() {
    const uploaded: {
      timeframe: TradeScreenshot["timeframe"];
      path: string;
      position: number;
    }[] = [];
    try {
      for (const { shot, position } of draft.plan.uploads) {
        const file = shot.file as File;
        const path = await uploadScreenshot(userId, file, await makeThumbnail(file));
        uploaded.push({ timeframe: shot.timeframe, path, position });
      }
      return uploaded;
    } catch {
      await removeScreenshotsQuietly(uploaded.map((u) => u.path));
      return null;
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const data = new FormData(e.currentTarget);
    const result = parseTradeForm(data, {
      side,
      accountIds: accounts.map((a) => a.id),
      base: trade,
      // Every account counts its own trades.
      nextNumber: nextTradeNumber(trades, String(data.get("accountId") ?? "")),
    });
    if ("error" in result) {
      toast.error(result.error);
      return;
    }

    // The pictures go to storage first (their paths are saved with the trade); the rest is instant.
    setSaving(true);
    const uploaded = await uploadPending();
    if (uploaded === null) {
      toast.error("Couldn't upload the screenshots. Check your connection and the file size.");
      setSaving(false);
      return;
    }

    const input = result.trade;
    const { symbol } = input;
    // Daily drawdown: compare the account's trades before and after this save.
    const account = accounts.find((a) => a.id === input.accountId);
    const newShots = (tradeId: string): TradeScreenshot[] =>
      uploaded.map((u) => ({ id: crypto.randomUUID(), tradeId, ...u }));
    if (trade) {
      updateTrade(trade.id, input);
      shots.save(newShots(trade.id), draft.plan.removed, draft.plan.moves);
      toast.success(`${symbol} trade updated`);
      if (account) {
        const after = trades.map((t) => (t.id === trade.id ? { ...input, id: t.id } : t));
        notifyDailyLoss(
          dailyLossAlert(account, trades, after, [input, trade], cycleStartOf(account.id, payouts)),
          { skipAlready: true },
        );
      }
    } else {
      const added = addTrade(input);
      shots.save(newShots(added.id), []);
      toast.success(`${side} ${symbol} trade logged`);
      if (account)
        notifyDailyLoss(
          dailyLossAlert(
            account,
            trades,
            [...trades, input],
            [input],
            cycleStartOf(account.id, payouts),
          ),
        );
    }
    onClose();
  }

  return (
    <ModalForm
      scroll={false}
      onSubmit={submit}
      onPaste={paste}
      footer={
        <ModalActions
          onCancel={onClose}
          disabled={accounts.length === 0 || saving}
          submit={saving ? "Saving…" : trade ? "Save changes" : "Save trade"}
        />
      }
    >
      <TradeFormFields
        trade={trade}
        state={state}
        accounts={accounts}
        defaultAccountId={defaultAccountId}
        nextNumberFor={(accountId) => nextTradeNumber(trades, accountId)}
        chartCount={draft.count}
        charts={<TradeChartsTab draft={draft} />}
      />
    </ModalForm>
  );
}

/**
 * Create (no `trade`) or edit (`trade`) dialog. Controlled: the caller owns `open`
 * (top-bar button, Trade History empty state, a trade's Edit button, …).
 */
export function TradeDialog({
  open,
  onOpenChange,
  trade = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The trade to edit; leave out to log a new one. */
  trade?: Trade | null | undefined;
}) {
  const editing = trade ?? null;
  const desktop = useDesktopApp() === "yes";
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={TrendingUp}
      title={editing ? "Edit trade" : "Log a new trade"}
      description={
        editing ? "Update the details of this trade." : "Record the details while they're fresh."
      }
      actions={
        editing && desktop ? (
          <HeaderAction
            icon={PictureInPicture2}
            label="Open chart window"
            title="Open the small chart window for this trade"
            onClick={() => openTrayWindow(editing.id)}
          />
        ) : undefined
      }
    >
      <TradeForm trade={editing} onClose={() => onOpenChange(false)} />
    </ModalShell>
  );
}
