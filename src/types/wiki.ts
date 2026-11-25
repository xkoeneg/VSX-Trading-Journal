/** One concept in the Knowledge Wiki (an order block, a killzone, a model). Optional DB fields are `null`. */
export interface WikiEntry {
  id: string;
  title: string;
  /** Free text; the four built-in ones have their own colour (see `lib/wiki`). */
  category: string;
  /** The core definition. */
  content: string;
  contextNotes: string;
  /** The entry criteria, in order. */
  keyRules: string[];
  /** Free text, e.g. "NY Open". */
  bestSession: string;
  /** Free text, e.g. "5m / 15m HTF". */
  timeframe: string;
  /** Diagram pictures (paths in the private `notice-images` bucket); the first is shown first. */
  images: string[];
  /** Ids of concepts the user linked by hand. Links also show from the other side. */
  related: string[];
  pinned: boolean;
  position: number;
  createdAt: string;
}

/** What the form hands back (the form makes the id, because pictures are filed under the user). */
export type WikiInput = Omit<WikiEntry, "position" | "createdAt">;

/** A ready-made concept the user can import (no id and no pictures). */
export type StandardConcept = Pick<
  WikiEntry,
  "title" | "category" | "content" | "keyRules" | "bestSession" | "timeframe"
>;
