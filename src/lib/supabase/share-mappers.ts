import { AVATAR_IDS, DEFAULT_USER_PROFILE, type AvatarId, type AvatarKind } from "@/types/profile";
import {
  EMPTY_SHARE,
  type ShareSettings,
  type ViewerSnapshot,
  type ViewerTrade,
} from "@/types/share";
import { TRADE_SIDES, type TradeOutcome } from "@/types/trading";

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): string | null => (typeof value === "string" ? value : null);
const num = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/** The owner's own settings (`share_get`). Anything unexpected reads as "nothing shared". */
export function shareFromJson(json: unknown): ShareSettings {
  if (!isObject(json)) return EMPTY_SHARE;
  return {
    investorCode: text(json["investorCode"]),
    friendCode: text(json["friendCode"]),
    hasMaster: json["hasMaster"] === true,
  };
}

const OUTCOMES: readonly TradeOutcome[] = ["Win", "Loss", "BE"];

function tradeFromJson(row: unknown): ViewerTrade | null {
  if (!isObject(row)) return null;
  const id = text(row["id"]);
  const symbol = text(row["symbol"]);
  const openedAt = text(row["opened_at"]);
  const side = TRADE_SIDES.find((s) => s === row["side"]);
  const outcome = OUTCOMES.find((o) => o === row["outcome"]);
  if (id === null || symbol === null || openedAt === null || !side || !outcome) return null;
  return {
    id,
    tradeNumber: num(row["trade_number"]) ?? 0,
    symbol,
    side,
    openedAt,
    closedAt: text(row["closed_at"]),
    r: num(row["r"]),
    outcome,
    pnl: num(row["pnl"]),
    risk: num(row["risk"]),
    account: text(row["account"]),
    shot: text(row["shot"]),
  };
}

const presetOf = (value: unknown): AvatarId =>
  AVATAR_IDS.find((id) => id === value) ?? DEFAULT_USER_PROFILE.avatarPreset;

/** What `viewer_snapshot` returned. null = wrong code or password (or a shape we don't know). */
export function viewerSnapshotFromJson(json: unknown): ViewerSnapshot | null {
  if (!isObject(json)) return null;
  const role =
    json["role"] === "investor" ? "investor" : json["role"] === "friend" ? "friend" : null;
  const owner = json["owner"];
  if (role === null || !isObject(owner) || !Array.isArray(json["trades"])) return null;

  const path = text(owner["avatarPath"]);
  const kind: AvatarKind = owner["avatarKind"] === "photo" && path !== null ? "photo" : "preset";
  const trades = json["trades"].map(tradeFromJson).filter((t): t is ViewerTrade => t !== null);

  return {
    role,
    owner: {
      name: text(owner["name"]) ?? "Trader",
      avatarKind: kind,
      avatarPreset: presetOf(owner["avatarPreset"]),
      avatarPath: path,
    },
    trades,
  };
}
