import { getSupabase } from "@/lib/supabase/client";
import {
  accountFromRow,
  accountToRow,
  journalOptionFromRow,
  journalOptionToRow,
  payoutFromRow,
  payoutToRow,
  screenshotFromRow,
  screenshotToRow,
  tradeFromRow,
  tradeToRow,
  type AccountRow,
  type JournalOptionRow,
  type PayoutRow,
  type TradeScreenshotRow,
  type TradeRow,
} from "@/lib/supabase/mappers";
import type { AccountRecord, Payout } from "@/types/account";
import type { JournalOption, Trade, TradeScreenshot } from "@/types/trading";

/** Supabase returns at most 1000 rows per request, so lists are read page by page. */
const READ_PAGE = 1000;
const INSERT_CHUNK = 500;
const DELETE_CHUNK = 100;

const chunks = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

export async function fetchAccounts(): Promise<AccountRecord[]> {
  const { data, error } = await getSupabase()
    .from("accounts")
    .select("*")
    .order("created_at", { ascending: true })
    .order("id");
  if (error) throw error;
  return (data as AccountRow[]).map(accountFromRow);
}

/** Every trade of the signed-in user, newest first. */
export async function fetchTrades(): Promise<Trade[]> {
  const trades: Trade[] = [];
  for (let from = 0; ; from += READ_PAGE) {
    const { data, error } = await getSupabase()
      .from("trades")
      .select("*")
      .order("opened_at", { ascending: false })
      .order("id")
      .range(from, from + READ_PAGE - 1);
    if (error) throw error;
    const rows = data as TradeRow[];
    trades.push(...rows.map(tradeFromRow));
    if (rows.length < READ_PAGE) break;
  }
  return trades;
}

export async function insertAccount(account: AccountRecord): Promise<void> {
  const { error } = await getSupabase().from("accounts").insert(accountToRow(account));
  if (error) throw error;
}

export async function updateAccountRow(account: AccountRecord): Promise<void> {
  const { error } = await getSupabase()
    .from("accounts")
    .update(accountToRow(account))
    .eq("id", account.id);
  if (error) throw error;
}

/** Also removes the account's trades (the foreign key cascades in the database). */
export async function deleteAccount(id: string): Promise<void> {
  const { error } = await getSupabase().from("accounts").delete().eq("id", id);
  if (error) throw error;
}

export async function insertTrades(trades: Trade[]): Promise<void> {
  for (const batch of chunks(trades, INSERT_CHUNK)) {
    const { error } = await getSupabase().from("trades").insert(batch.map(tradeToRow));
    if (error) throw error;
  }
}

export async function updateTradeRow(trade: Trade): Promise<void> {
  const { error } = await getSupabase().from("trades").update(tradeToRow(trade)).eq("id", trade.id);
  if (error) throw error;
}

export async function deleteTrades(ids: string[]): Promise<void> {
  for (const batch of chunks(ids, DELETE_CHUNK)) {
    const { error } = await getSupabase().from("trades").delete().in("id", batch);
    if (error) throw error;
  }
}

/** Every payout of the signed-in user, newest first. */
export async function fetchPayouts(): Promise<Payout[]> {
  const { data, error } = await getSupabase()
    .from("payouts")
    .select("*")
    .order("paid_at", { ascending: false })
    .order("id");
  if (error) throw error;
  return (data as PayoutRow[]).map(payoutFromRow);
}

export async function insertPayout(payout: Payout): Promise<void> {
  const { error } = await getSupabase().from("payouts").insert(payoutToRow(payout));
  if (error) throw error;
}

export async function deletePayout(id: string): Promise<void> {
  const { error } = await getSupabase().from("payouts").delete().eq("id", id);
  if (error) throw error;
}

/** The user's saved setups, confluences and mistakes. */
export async function fetchJournalOptions(): Promise<JournalOption[]> {
  const { data, error } = await getSupabase()
    .from("journal_options")
    .select("*")
    .order("created_at", { ascending: true })
    .order("id");
  if (error) throw error;
  return (data as JournalOptionRow[]).map(journalOptionFromRow);
}

export async function insertJournalOption(option: JournalOption): Promise<void> {
  const { error } = await getSupabase().from("journal_options").insert(journalOptionToRow(option));
  if (error) throw error;
}

/** Saves changed choices (a new colour or a new order); each is matched by its id. */
export async function updateJournalOptions(options: JournalOption[]): Promise<void> {
  if (options.length === 0) return;
  const { error } = await getSupabase()
    .from("journal_options")
    .upsert(options.map(journalOptionToRow), { onConflict: "id" });
  if (error) throw error;
}

export async function deleteJournalOption(id: string): Promise<void> {
  const { error } = await getSupabase().from("journal_options").delete().eq("id", id);
  if (error) throw error;
}

/** Every chart screenshot of the signed-in user's trades. */
export async function fetchTradeScreenshots(): Promise<TradeScreenshot[]> {
  const shots: TradeScreenshot[] = [];
  for (let from = 0; ; from += READ_PAGE) {
    const { data, error } = await getSupabase()
      .from("trade_screenshots")
      .select("*")
      .order("created_at", { ascending: true })
      .order("id")
      .range(from, from + READ_PAGE - 1);
    if (error) throw error;
    const rows = data as TradeScreenshotRow[];
    shots.push(...rows.map(screenshotFromRow));
    if (rows.length < READ_PAGE) break;
  }
  return shots;
}

export async function insertTradeScreenshots(shots: TradeScreenshot[]): Promise<void> {
  for (const batch of chunks(shots, INSERT_CHUNK)) {
    const { error } = await getSupabase()
      .from("trade_screenshots")
      .insert(batch.map(screenshotToRow));
    if (error) throw error;
  }
}

/** Saves the new place of pictures that were dragged into a different order. */
export async function updateScreenshotPositions(
  moves: { id: string; position: number }[],
): Promise<void> {
  const results = await Promise.all(
    moves.map(({ id, position }) =>
      getSupabase().from("trade_screenshots").update({ position }).eq("id", id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}

export async function deleteTradeScreenshots(ids: string[]): Promise<void> {
  for (const batch of chunks(ids, DELETE_CHUNK)) {
    const { error } = await getSupabase().from("trade_screenshots").delete().in("id", batch);
    if (error) throw error;
  }
}
