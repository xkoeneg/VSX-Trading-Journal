import { getSupabase } from "@/lib/supabase/client";
import {
  itemFromRow,
  itemToRow,
  pillarFromRow,
  pillarToRow,
  settingsFromRow,
  settingsToRow,
  strategyFromRow,
  strategyToRow,
  type PlaybookItemRow,
  type PlaybookPillarRow,
  type PlaybookSettingsRow,
  type PlaybookStrategyRow,
} from "@/lib/supabase/playbook-mappers";
import type {
  PlaybookItem,
  PlaybookPillar,
  PlaybookSettings,
  PlaybookStrategy,
} from "@/types/playbook";

/** The user's pillars, in the order they keep them. */
export async function fetchPlaybookPillars(): Promise<PlaybookPillar[]> {
  const { data, error } = await getSupabase()
    .from("playbook_pillars")
    .select("*")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id");
  if (error) throw error;
  return (data as PlaybookPillarRow[]).map(pillarFromRow);
}

/** Every rule and divider. A playbook is a few hundred lines at most, so one read is enough. */
export async function fetchPlaybookItems(): Promise<PlaybookItem[]> {
  const { data, error } = await getSupabase()
    .from("playbook_items")
    .select("*")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id");
  if (error) throw error;
  return (data as PlaybookItemRow[]).map(itemFromRow);
}

/** The page's layout choice; a user who never changed it gets the defaults. */
export async function fetchPlaybookSettings(): Promise<PlaybookSettings> {
  const { data, error } = await getSupabase().from("playbook_settings").select("*").maybeSingle();
  if (error) throw error;
  return settingsFromRow(data as PlaybookSettingsRow | null);
}

export async function insertPlaybookPillars(pillars: PlaybookPillar[]): Promise<void> {
  const { error } = await getSupabase().from("playbook_pillars").insert(pillars.map(pillarToRow));
  if (error) throw error;
}

/** Saves changed pillars; each is matched by its id. */
export async function upsertPlaybookPillars(pillars: PlaybookPillar[]): Promise<void> {
  if (pillars.length === 0) return;
  const { error } = await getSupabase()
    .from("playbook_pillars")
    .upsert(pillars.map(pillarToRow), { onConflict: "id" });
  if (error) throw error;
}

/** Also removes the pillar's rules and dividers (the foreign key cascades in the database). */
export async function deletePlaybookPillar(id: string): Promise<void> {
  const { error } = await getSupabase().from("playbook_pillars").delete().eq("id", id);
  if (error) throw error;
}

export async function insertPlaybookItems(items: PlaybookItem[]): Promise<void> {
  const { error } = await getSupabase().from("playbook_items").insert(items.map(itemToRow));
  if (error) throw error;
}

/** Saves changed rules or dividers; each is matched by its id. */
export async function upsertPlaybookItems(items: PlaybookItem[]): Promise<void> {
  if (items.length === 0) return;
  const { error } = await getSupabase()
    .from("playbook_items")
    .upsert(items.map(itemToRow), { onConflict: "id" });
  if (error) throw error;
}

export async function deletePlaybookItem(id: string): Promise<void> {
  const { error } = await getSupabase().from("playbook_items").delete().eq("id", id);
  if (error) throw error;
}

/** Saves only the settings that changed; `user_id` is filled in by the database. */
export async function savePlaybookSettings(change: Partial<PlaybookSettings>): Promise<void> {
  const { error } = await getSupabase()
    .from("playbook_settings")
    .upsert(settingsToRow(change), { onConflict: "user_id" });
  if (error) throw error;
}

/** The user's strategies, in the order they keep them. */
export async function fetchPlaybookStrategies(): Promise<PlaybookStrategy[]> {
  const { data, error } = await getSupabase()
    .from("playbook_strategies")
    .select("*")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id");
  if (error) throw error;
  return (data as PlaybookStrategyRow[]).map(strategyFromRow);
}

export async function insertPlaybookStrategy(strategy: PlaybookStrategy): Promise<void> {
  const { error } = await getSupabase().from("playbook_strategies").insert(strategyToRow(strategy));
  if (error) throw error;
}

/** Saves changed strategies (an edit or a new order); each is matched by its id. */
export async function upsertPlaybookStrategies(strategies: PlaybookStrategy[]): Promise<void> {
  if (strategies.length === 0) return;
  const { error } = await getSupabase()
    .from("playbook_strategies")
    .upsert(strategies.map(strategyToRow), { onConflict: "id" });
  if (error) throw error;
}

export async function deletePlaybookStrategy(id: string): Promise<void> {
  const { error } = await getSupabase().from("playbook_strategies").delete().eq("id", id);
  if (error) throw error;
}
