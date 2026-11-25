import { Clock, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import type { ReactNode } from "react";
import { formatR, formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { tradeOutcome, tradeR } from "@/lib/trades";
import { pointsBetween, tradeDuration } from "@/lib/trade-preview";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="surface-inset min-w-0 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="num mt-0.5 truncate text-sm font-medium">{children}</p>
    </div>
  );
}

const Pts = ({ n }: { n: string | null }) =>
  n === null ? null : <span className="font-normal text-muted-foreground"> ({n} pts)</span>;

/** The big P&L number, tinted by how the trade went. */
export function PnlBanner({ t }: { t: Trade }) {
  const outcome = tradeOutcome(t);
  const tint =
    outcome === "BE"
      ? "border-border bg-muted/40 text-muted-foreground"
      : t.pnl > 0
        ? "border-profit/30 bg-profit/10"
        : "border-loss/30 bg-loss/10";
  return (
    <div className={cn("flex items-center justify-center gap-3 rounded-xl border p-4", tint)}>
      <span className="text-sm text-muted-foreground">P&amp;L</span>
      <span className={cn("num text-3xl font-semibold", outcome !== "BE" && toneText(t.pnl >= 0))}>
        {formatUsd(t.pnl, { showSign: true, decimals: 2 })}
      </span>
    </div>
  );
}

/** Start → end, and how long it lasted. */
export function TimeRow({ t }: { t: Trade }) {
  const duration = tradeDuration(t.openedAt, t.closedAt);
  const otherDay =
    t.closedAt !== null &&
    new Date(t.closedAt).toDateString() !== new Date(t.openedAt).toDateString();
  return (
    <div className="surface-inset flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
      <p className="num flex items-center gap-2 text-muted-foreground">
        <Clock className="size-4" />
        Start <span className="font-medium text-foreground">{formatTradeClock(t.openedAt)}</span>
        {t.closedAt !== null && (
          <>
            → End{" "}
            <span className="font-medium text-foreground">
              {otherDay && `${formatTradeDate(t.closedAt)} `}
              {formatTradeClock(t.closedAt)}
            </span>
          </>
        )}
      </p>
      {duration !== null && (
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          Duration: {duration}
        </span>
      )}
    </div>
  );
}

/** The eight numbers of a trade. `className` can set the columns (the Review dialog keeps four). */
export function StatTiles({ t, className }: { t: Trade; className?: string | undefined }) {
  const r = tradeR(t);
  const dash = "—";
  return (
    <div className={cn("grid grid-cols-2 gap-2 @lg:grid-cols-4", className)}>
      <Tile label="Entry">{t.entry ?? dash}</Tile>
      <Tile label="Exit">{t.exit ?? dash}</Tile>
      <Tile label="Size">{t.size ?? dash}</Tile>
      <Tile label="Result">{r === null ? dash : formatR(r)}</Tile>
      <Tile label="Stop loss">
        {t.stopLoss ?? dash}
        <Pts n={pointsBetween(t.entry, t.stopLoss)} />
      </Tile>
      <Tile label="Take profit">
        {t.takeProfit ?? dash}
        <Pts n={pointsBetween(t.entry, t.takeProfit)} />
      </Tile>
      <Tile label="Risk">{t.risk === null ? dash : formatUsd(t.risk, { decimals: 2 })}</Tile>
      <Tile label="Session">{t.session ?? dash}</Tile>
    </div>
  );
}

const RULES = {
  followed: {
    text: "Rules followed",
    Icon: ShieldCheck,
    cls: "border-profit/30 bg-profit/10 text-profit",
  },
  broken: { text: "Rules broken", Icon: ShieldAlert, cls: "border-loss/30 bg-loss/10 text-loss" },
  none: {
    text: "Rules not reviewed",
    Icon: ShieldQuestion,
    cls: "border-border bg-muted/40 text-muted-foreground",
  },
} as const;

export function RulesBadge({ t }: { t: Trade }) {
  const { text, Icon, cls } = RULES[t.rules ?? "none"];
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm", cls)}
    >
      <Icon className="size-4" /> {text}
    </span>
  );
}
