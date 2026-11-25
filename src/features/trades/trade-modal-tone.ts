import type { ModalTone } from "@/components/common/modal-header";
import { tradeOutcome } from "@/lib/trades";
import type { Trade } from "@/types/trading";

/** The tone of a trade's modal header: green for a win, red for a loss, grey for break-even. */
export function tradeModalTone(trade: Trade): ModalTone {
  const outcome = tradeOutcome(trade);
  return outcome === "Win" ? "profit" : outcome === "Loss" ? "loss" : "neutral";
}
