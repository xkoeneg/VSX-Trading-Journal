import { toast } from "sonner";
import type { DailyLossAlert } from "@/lib/account";

/** Shows the daily-loss warning after trades are saved: red when liquidated, yellow otherwise. */
export function notifyDailyLoss(alert: DailyLossAlert | null, { skipAlready = false } = {}) {
  if (!alert || (skipAlready && alert.kind === "already")) return;
  if (alert.kind === "liquidated") toast.error(alert.message, { duration: 10_000 });
  else toast.warning(alert.message, { duration: 8_000 });
}
