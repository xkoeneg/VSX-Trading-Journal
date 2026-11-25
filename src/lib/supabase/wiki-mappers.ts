import type { WikiEntry } from "@/types/wiki";

/** Row shape of the `wiki_entries` table (see supabase/wiki-entries.sql). The JSON column is untrusted. */
export interface WikiRow {
  id: string;
  title: string;
  category: string;
  content: string;
  context_notes: string;
  key_rules: string[] | null;
  best_session: string;
  timeframe: string;
  images: unknown;
  related: string[] | null;
  pinned: boolean;
  position: number;
  created_at: string;
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export const wikiFromRow = (row: WikiRow): WikiEntry => ({
  id: row.id,
  title: row.title,
  category: row.category,
  content: row.content,
  contextNotes: row.context_notes,
  keyRules: strings(row.key_rules),
  bestSession: row.best_session,
  timeframe: row.timeframe,
  images: strings(row.images),
  related: strings(row.related),
  pinned: row.pinned,
  position: row.position,
  createdAt: new Date(row.created_at).toISOString(),
});

/** `user_id` is not sent: the database fills it in. `created_at` is sent so imports keep their order. */
export const wikiToRow = (e: WikiEntry): WikiRow => ({
  id: e.id,
  title: e.title,
  category: e.category,
  content: e.content,
  context_notes: e.contextNotes,
  key_rules: e.keyRules,
  best_session: e.bestSession,
  timeframe: e.timeframe,
  images: e.images,
  related: e.related,
  pinned: e.pinned,
  position: e.position,
  created_at: e.createdAt,
});
