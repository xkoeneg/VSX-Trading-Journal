import { toast } from "sonner";
import type { ScreenshotDraft } from "@/features/trades/use-screenshot-draft";
import { readClipboard, tradingViewLink } from "@/lib/chart-paste";
import type { TradeTimeframe } from "@/types/trading";

/**
 * The "Paste" button of a timeframe card: takes the picture on the clipboard (or a TradingView
 * link) and adds it to that timeframe, the same as Ctrl+V would. The browser asks for permission
 * the first time.
 */
export async function pasteFromClipboard(draft: ScreenshotDraft, timeframe: TradeTimeframe) {
  draft.setActive(timeframe);
  try {
    const { images, text } = await readClipboard();
    if (images.length > 0) {
      draft.add(timeframe, images);
      return;
    }
    const link = tradingViewLink(text);
    if (link) {
      await draft.addLink(timeframe, link);
      return;
    }
    toast.error("No picture on the clipboard", {
      description: "Copy one first. In TradingView: camera icon → Copy image.",
    });
  } catch {
    toast.error("Couldn't read the clipboard", {
      description: "Allow clipboard access for this site when the browser asks, or press Ctrl+V.",
    });
  }
}
