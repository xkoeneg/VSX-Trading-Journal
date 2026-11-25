import { toCsv, parseDelimited, type CsvCell } from "@/lib/csv";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { cleanPreferences, type Preferences } from "@/lib/preferences";
import { nextTradeNumber, tradeOutcome, tradeR } from "@/lib/trades";
import type { AccountRecord, Payout } from "@/types/account";
import type { LifeState } from "@/types/life";
import type { NotebookEntry, NotebookFolder } from "@/types/notebook";
import type { MarketNotice } from "@/types/notices";
import type { UserProfile } from "@/types/profile";
import type {
  PlaybookItem,
  PlaybookPillar,
  PlaybookSettings,
  PlaybookStrategy,
} from "@/types/playbook";
import type { JournalOption, Trade, TradeScreenshot } from "@/types/trading";
import type { WikiEntry } from "@/types/wiki";

/* ─────────────────────────── Full system backup ─────────────────────────── */

export const BACKUP_FORMAT = "vsx-backup";
export const BACKUP_VERSION = 2;

/**
 * Everything the journal keeps in the database. Pictures are not part of this data: it only holds
 * where they are stored (their path). A backup made with pictures is a .zip that carries the
 * picture files next to this data (see `lib/backup-zip.ts`).
 */
export interface BackupData {
  accounts: AccountRecord[];
  payouts: Payout[];
  trades: Trade[];
  screenshots: TradeScreenshot[];
  journalOptions: JournalOption[];
  playbookPillars: PlaybookPillar[];
  playbookItems: PlaybookItem[];
  playbookStrategies: PlaybookStrategy[];
  playbookSettings: PlaybookSettings;
  life: LifeState;
  notices: MarketNotice[];
  wiki: WikiEntry[];
  notebookEntries: NotebookEntry[];
  notebookFolders: NotebookFolder[];
  /** Name, avatar and "hide email". Absent in a file that doesn't have it (nothing is changed then). */
  profile?: UserProfile;
  /** Broker time, symbol list and calendar source. Absent likewise. */
  preferences?: Preferences;
}

/** Which picture file in the .zip belongs to which stored path. */
export interface PictureRef {
  /** "trade" = a trade screenshot, "profile" = the profile photo, "notice" = a Market Notices or Wiki picture. */
  kind: "trade" | "profile" | "notice";
  /** The path it had when the backup was made. */
  path: string;
  /** The file's name inside the .zip. */
  file: string;
  /** The small preview's name inside the .zip, when there is one. */
  thumb?: string;
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: BackupData;
  /** Only in a .zip backup. */
  pictures?: PictureRef[];
}

const LIST_KEYS = [
  "accounts",
  "payouts",
  "trades",
  "screenshots",
  "journalOptions",
  "playbookPillars",
  "playbookItems",
  "playbookStrategies",
  "notices",
  "wiki",
  "notebookEntries",
  "notebookFolders",
] as const satisfies readonly (keyof BackupData)[];

export function buildBackup(
  data: BackupData,
  now: Date = new Date(),
  pictures: PictureRef[] = [],
): BackupFile {
  const file: BackupFile = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data,
  };
  return pictures.length > 0 ? { ...file, pictures } : file;
}

/** What a restore will put back, for the confirmation text. Empty groups are left out. */
export function backupSummary(data: BackupData): string[] {
  const part = (n: number, one: string, many: string) =>
    n > 0 ? `${n} ${n === 1 ? one : many}` : null;
  return [
    part(data.accounts.length, "account", "accounts"),
    part(data.trades.length, "trade", "trades"),
    part(data.payouts.length, "payout", "payouts"),
    part(data.playbookItems.length, "playbook rule", "playbook rules"),
    part(data.playbookStrategies.length, "strategy", "strategies"),
    part(data.notices.length, "market notice", "market notices"),
    part(data.wiki.length, "wiki concept", "wiki concepts"),
    part(data.notebookEntries.length, "note", "notes"),
    data.profile ? "your profile" : null,
  ].filter((p): p is string => p !== null);
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isRecordList = (v: unknown): boolean =>
  Array.isArray(v) && v.every((item) => isRecord(item) && typeof item["id"] === "string");

export type ParsedBackup = { ok: true; file: BackupFile } | { ok: false; error: string };

/** Reads and checks a backup file before anything is changed. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't a valid backup (it isn't JSON)." };
  }
  if (!isRecord(raw) || raw["format"] !== BACKUP_FORMAT) {
    return { ok: false, error: "That isn't a VSX full backup file." };
  }
  const version = raw["version"];
  if (typeof version !== "number" || version > BACKUP_VERSION) {
    return { ok: false, error: "That backup was made by a newer version of VSX." };
  }
  const data = raw["data"];
  if (!isRecord(data)) return { ok: false, error: "The backup has no data inside." };
  for (const key of LIST_KEYS) {
    if (!isRecordList(data[key])) return { ok: false, error: `The backup is damaged (${key}).` };
  }
  if (!isRecord(data["playbookSettings"]) || !isRecord(data["life"])) {
    return { ok: false, error: "The backup is damaged (settings)." };
  }

  const backup = data as unknown as BackupData;
  if ("preferences" in data) backup.preferences = cleanPreferences(data["preferences"]);
  if ("profile" in data && !isRecord(data["profile"])) delete backup.profile;
  const accountIds = new Set(backup.accounts.map((a) => a.id));
  const tradeIds = new Set(backup.trades.map((t) => t.id));
  if (
    backup.trades.some((t) => !accountIds.has(t.accountId)) ||
    backup.payouts.some((p) => !accountIds.has(p.accountId)) ||
    backup.screenshots.some((s) => !tradeIds.has(s.tradeId))
  ) {
    return { ok: false, error: "The backup is damaged (trades without an account)." };
  }
  return { ok: true, file: { ...(raw as unknown as BackupFile), data: backup } };
}

/* ───────────────────────────── Trades only ──────────────────────────────── */

export const TRADES_FORMAT = "vsx-trades";

export interface TradesFile {
  format: typeof TRADES_FORMAT;
  version: number;
  exportedAt: string;
  /** The accounts the trades belong to, so a trade can find its account by name in another journal. */
  accounts: { id: string; name: string }[];
  trades: Trade[];
  screenshots: TradeScreenshot[];
}

export type NamedAccount = { id: string; name: string };

export function buildTradesFile(
  trades: Trade[],
  accounts: NamedAccount[],
  screenshots: TradeScreenshot[],
  now: Date = new Date(),
): TradesFile {
  const ids = new Set(trades.map((t) => t.id));
  return {
    format: TRADES_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    accounts: accounts.map((a) => ({ id: a.id, name: a.name })),
    trades,
    screenshots: screenshots.filter((s) => ids.has(s.tradeId)),
  };
}

const CSV_HEADER = [
  "Date",
  "Account",
  "Pair",
  "Side",
  "Entry",
  "Exit",
  "Size",
  "Risk",
  "PnL",
  "R:R",
  "Status",
] as const;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** A simple spreadsheet view: one row per trade, oldest first. */
export function tradesToCsv(trades: Trade[], accounts: NamedAccount[]): string {
  const names = new Map(accounts.map((a) => [a.id, a.name]));
  const rows: CsvCell[][] = [[...CSV_HEADER]];
  for (const t of [...trades].sort((a, b) => a.openedAt.localeCompare(b.openedAt))) {
    const r = tradeR(t);
    rows.push([
      t.openedAt,
      names.get(t.accountId) ?? "",
      t.symbol,
      t.side,
      t.entry,
      t.exit,
      t.size,
      t.risk,
      t.pnl,
      r === null ? null : round2(r),
      tradeOutcome(t),
    ]);
  }
  return toCsv(rows);
}

export interface TradesImportPlan {
  trades: Trade[];
  screenshots: TradeScreenshot[];
  /** Rows whose account is not in this journal. */
  noAccount: number;
  /** Trades that are already here. */
  duplicates: number;
  /** CSV rows that could not be read (no date, no P&L…). */
  unreadable: number;
}

export type ParsedTradesImport =
  { ok: true; plan: TradesImportPlan } | { ok: false; error: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Text cells that start like a formula were saved with a leading ' (see `toCsv`). */
const unguard = (s: string) => (s.startsWith("'") ? s.slice(1) : s);

function num(cell: string | undefined): number | null {
  if (cell === undefined) return null;
  const clean = cell.replace(/[$,\s]/g, "");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

/** Same trade already in the journal? (same account, time, pair and result) */
const tradeKey = (t: Pick<Trade, "accountId" | "openedAt" | "symbol" | "pnl">) =>
  `${t.accountId}|${t.openedAt}|${t.symbol}|${t.pnl}`;

/** Gives every new trade a free `#` in its account: its own when it is free, else the next one. */
function numbered(incoming: Trade[], existing: Trade[]): Trade[] {
  const taken = new Map<string, Set<number>>();
  const used = (accountId: string) => {
    let set = taken.get(accountId);
    if (!set) {
      set = new Set(existing.filter((t) => t.accountId === accountId).map((t) => t.tradeNumber));
      taken.set(accountId, set);
    }
    return set;
  };
  const sorted = [...incoming].sort((a, b) => a.openedAt.localeCompare(b.openedAt));
  return sorted.map((t) => {
    const set = used(t.accountId);
    let n = t.tradeNumber;
    if (!Number.isInteger(n) || n < 1 || set.has(n)) {
      n = nextTradeNumber(
        [...set].map((x) => ({ accountId: t.accountId, tradeNumber: x })),
        t.accountId,
      );
    }
    set.add(n);
    return { ...t, tradeNumber: n };
  });
}

function parseCsvTrades(
  text: string,
  accounts: NamedAccount[],
): { trades: Trade[]; noAccount: number; unreadable: number } | string {
  const rows = parseDelimited(text, ",");
  const header = rows[0]?.map(norm) ?? [];
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const iDate = col("date", "opened", "openedat");
  const iAccount = col("account");
  const iPair = col("pair", "symbol");
  const iPnl = col("pnl", "pl", "profit");
  if (iDate < 0 || iAccount < 0 || iPair < 0 || iPnl < 0) {
    return "That CSV needs the columns Date, Account, Pair and PnL.";
  }
  const iSide = col("side");
  const iEntry = col("entry");
  const iExit = col("exit");
  const iSize = col("size");
  const iRisk = col("risk");
  const iRr = col("rr", "r");

  const byName = new Map(accounts.map((a) => [a.name.trim().toLowerCase(), a.id]));
  const trades: Trade[] = [];
  let noAccount = 0;
  let unreadable = 0;
  for (const row of rows.slice(1)) {
    const cell = (i: number) => (i < 0 ? undefined : row[i]);
    const opened = new Date(cell(iDate) ?? "");
    const pnl = num(cell(iPnl));
    const symbol = unguard(cell(iPair) ?? "").trim();
    if (Number.isNaN(opened.getTime()) || pnl === null || symbol === "") {
      unreadable += 1;
      continue;
    }
    const accountId = byName.get(
      unguard(cell(iAccount) ?? "")
        .trim()
        .toLowerCase(),
    );
    if (!accountId) {
      noAccount += 1;
      continue;
    }
    const rr = num(cell(iRr));
    let risk = num(cell(iRisk));
    if (risk === null && rr !== null && rr !== 0 && pnl / rr > 0) risk = round2(pnl / rr);
    trades.push({
      id: crypto.randomUUID(),
      accountId,
      tradeNumber: 0,
      symbol,
      side: (cell(iSide) ?? "").toLowerCase() === "short" ? "Short" : "Long",
      session: null,
      setups: [],
      confluences: [],
      mistakes: [],
      tags: [],
      entry: num(cell(iEntry)),
      exit: num(cell(iExit)),
      stopLoss: null,
      takeProfit: null,
      size: num(cell(iSize)),
      pnl,
      risk,
      openedAt: opened.toISOString(),
      closedAt: null,
      notes: null,
      rules: null,
      mistakesAnalysis: null,
      lessons: null,
      emotions: [],
      reviewedAt: null,
      chartNotes: NO_CHART_NOTES,
    });
  }
  return { trades, noAccount, unreadable };
}

function parseJsonTrades(
  raw: unknown,
  accounts: NamedAccount[],
): { trades: Trade[]; screenshots: TradeScreenshot[]; noAccount: number } | string {
  if (!isRecord(raw) || raw["format"] !== TRADES_FORMAT) return "That isn't a VSX trades file.";
  const version = raw["version"];
  if (typeof version !== "number" || version > BACKUP_VERSION) {
    return "That file was made by a newer version of VSX.";
  }
  const { trades, screenshots, accounts: theirs } = raw;
  if (!isRecordList(trades) || !isRecordList(screenshots) || !isRecordList(theirs)) {
    return "That trades file is damaged.";
  }
  const here = new Map(accounts.map((a) => [a.id, a.id]));
  const byName = new Map(accounts.map((a) => [a.name.trim().toLowerCase(), a.id]));
  const target = new Map<string, string>();
  for (const a of theirs as unknown as NamedAccount[]) {
    const id = here.get(a.id) ?? byName.get(String(a.name).trim().toLowerCase());
    if (id) target.set(a.id, id);
  }
  let noAccount = 0;
  const kept: Trade[] = [];
  for (const t of trades as unknown as Trade[]) {
    const accountId = target.get(t.accountId);
    if (!accountId) {
      noAccount += 1;
      continue;
    }
    kept.push({ ...t, accountId });
  }
  const ids = new Set(kept.map((t) => t.id));
  return {
    trades: kept,
    screenshots: (screenshots as unknown as TradeScreenshot[]).filter((s) => ids.has(s.tradeId)),
    noAccount,
  };
}

/** Works out what importing a trades file (.csv or .json) would add; changes nothing. */
export function planTradesImport(
  text: string,
  fileName: string,
  accounts: NamedAccount[],
  existing: Trade[],
): ParsedTradesImport {
  let incoming: Trade[];
  let screenshots: TradeScreenshot[] = [];
  let noAccount: number;
  let unreadable = 0;

  const isJson = fileName.toLowerCase().endsWith(".json") || text.trimStart().startsWith("{");
  if (isJson) {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, error: "That file isn't valid JSON." };
    }
    const parsed = parseJsonTrades(raw, accounts);
    if (typeof parsed === "string") return { ok: false, error: parsed };
    ({ trades: incoming, screenshots, noAccount } = parsed);
  } else {
    const parsed = parseCsvTrades(text, accounts);
    if (typeof parsed === "string") return { ok: false, error: parsed };
    ({ trades: incoming, noAccount, unreadable } = parsed);
  }

  const ids = new Set(existing.map((t) => t.id));
  const keys = new Set(existing.map(tradeKey));
  const fresh: Trade[] = [];
  let duplicates = 0;
  for (const t of incoming) {
    if (ids.has(t.id) || keys.has(tradeKey(t))) {
      duplicates += 1;
      continue;
    }
    ids.add(t.id);
    keys.add(tradeKey(t));
    fresh.push(t);
  }
  const freshIds = new Set(fresh.map((t) => t.id));
  return {
    ok: true,
    plan: {
      trades: numbered(fresh, existing),
      screenshots: screenshots.filter((s) => freshIds.has(s.tradeId)),
      noAccount,
      duplicates,
      unreadable,
    },
  };
}
