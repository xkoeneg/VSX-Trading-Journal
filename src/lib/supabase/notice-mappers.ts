import { NOTICE_TYPES, type MarketNotice, type NoticePart, type NoticeType } from "@/types/notices";

/** Row shape of the `market_notices` table (see supabase/market-notices.sql). JSON columns are untrusted. */
export interface NoticeRow {
  id: string;
  type: string;
  title: string;
  session: string | null;
  asset: string | null;
  tags: string[] | null;
  headline: string;
  details: string;
  consequence: string;
  fix_headline: string;
  fix_details: string;
  images: unknown;
  parts: unknown;
  position: number;
  created_at: string;
}

const isRec = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v : "");
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const partsFromJson = (v: unknown): NoticePart[] =>
  (Array.isArray(v) ? v.filter(isRec) : []).flatMap((p) =>
    text(p["id"]) === ""
      ? []
      : [
          {
            id: text(p["id"]),
            title: text(p["title"]),
            notes: text(p["notes"]),
            images: strings(p["images"]),
          },
        ],
  );

export const noticeFromRow = (row: NoticeRow): MarketNotice => ({
  id: row.id,
  // A type this version doesn't know shows as an insight instead of breaking the page.
  type: (NOTICE_TYPES as readonly string[]).includes(row.type)
    ? (row.type as NoticeType)
    : "insight",
  title: row.title,
  session: row.session,
  asset: row.asset,
  tags: row.tags ?? [],
  headline: row.headline,
  details: row.details,
  consequence: row.consequence,
  fixHeadline: row.fix_headline,
  fixDetails: row.fix_details,
  images: strings(row.images),
  parts: partsFromJson(row.parts),
  position: row.position,
  createdAt: new Date(row.created_at).toISOString(),
});

/** `user_id` and `created_at` are not sent: the database fills them in. */
export const noticeToRow = (n: MarketNotice): Omit<NoticeRow, "created_at"> => ({
  id: n.id,
  type: n.type,
  title: n.title,
  session: n.session,
  asset: n.asset,
  tags: n.tags,
  headline: n.headline,
  details: n.details,
  consequence: n.consequence,
  fix_headline: n.fixHeadline,
  fix_details: n.fixDetails,
  images: n.images,
  parts: n.parts,
  position: n.position,
});
