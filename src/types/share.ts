import type { AvatarId, AvatarKind } from "@/types/profile";
import type { TradeOutcome, TradeSide } from "@/types/trading";

/** The two kinds of viewer. Each one has its own passcode; both share one master password. */
export const SHARE_ROLES = ["investor", "friend"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];

/** What the owner sees in Profile → Privacy & sharing (the master password itself is never read back). */
export interface ShareSettings {
  investorCode: string | null;
  friendCode: string | null;
  hasMaster: boolean;
}

export const EMPTY_SHARE: ShareSettings = {
  investorCode: null,
  friendCode: null,
  hasMaster: false,
};

/**
 * One trade as a viewer gets it: the short preview only. There is no session, setups, rules, confluences,
 * mistakes, notes, lessons or emotions here, on purpose: the database never sends them. The one picture
 * is `shot`, the trade's Execution/Result screenshot; no other chart goes out.
 * `pnl`, `risk` and `account` are only filled for an investor; a friend gets `r` and the outcome.
 */
export interface ViewerTrade {
  id: string;
  tradeNumber: number;
  symbol: string;
  side: TradeSide;
  /** ISO 8601, UTC. */
  openedAt: string;
  closedAt: string | null;
  /** P&L ÷ risk, rounded to 2 decimals. null when the trade has no risk. */
  r: number | null;
  outcome: TradeOutcome;
  pnl: number | null;
  risk: number | null;
  account: string | null;
  /** Path of the Execution/Result picture in the `trade-screenshots` bucket; null = the trade has none. */
  shot: string | null;
}

export interface ViewerOwner {
  name: string;
  avatarKind: AvatarKind;
  avatarPreset: AvatarId;
  /** Path in the `profile-photos` bucket when the owner uses a photo. */
  avatarPath: string | null;
}

/** Everything a viewer is allowed to see, newest trade first. */
export interface ViewerSnapshot {
  role: ShareRole;
  owner: ViewerOwner;
  trades: ViewerTrade[];
}
