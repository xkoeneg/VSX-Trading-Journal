import type { MarketNotice, NoticeInput, NoticeType } from "@/types/notices";

export const NOTICE_META: Record<
  NoticeType,
  { label: string; plural: string; short: string; description: string }
> = {
  insight: {
    label: "Price action insight",
    plural: "Insights",
    short: "insight",
    description: "Something you noticed that works",
  },
  mistake: {
    label: "Anti-mistake trap",
    plural: "Traps",
    short: "trap",
    description: "A mistake to recognise before it costs you",
  },
};

export const STARTER_SESSIONS = ["Asia", "London", "New York"];
export const NOTICE_PAGE_SIZE = 8;

export const emptyNotice = (type: NoticeType = "insight"): NoticeInput => ({
  id: crypto.randomUUID(),
  type,
  title: "",
  session: null,
  asset: null,
  tags: [],
  headline: "",
  details: "",
  consequence: "",
  fixHeadline: "",
  fixDetails: "",
  images: [],
  parts: [],
});

export const noticeToInput = (n: MarketNotice): NoticeInput => ({
  id: n.id,
  type: n.type,
  title: n.title,
  session: n.session,
  asset: n.asset,
  tags: n.tags,
  headline: n.headline,
  details: n.details,
  consequence: n.consequence,
  fixHeadline: n.fixHeadline,
  fixDetails: n.fixDetails,
  images: n.images,
  parts: n.parts,
});

/** Every picture path a notice uses: its charts and the pictures of its parts. */
export const noticeImagePaths = (n: Pick<MarketNotice, "images" | "parts">): string[] => [
  ...n.images,
  ...n.parts.flatMap((p) => p.images),
];

export type NoticeFilter = NoticeType | "all";

/** Type tab + free text (title, headline, details, asset, session, tags, parts). Keeps the order. */
export function filterNotices(
  notices: MarketNotice[],
  type: NoticeFilter,
  query: string,
): MarketNotice[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return notices.filter((n) => {
    if (type !== "all" && n.type !== type) return false;
    if (terms.length === 0) return true;
    const haystack = [
      n.title,
      n.headline,
      n.details,
      n.consequence,
      n.fixHeadline,
      n.fixDetails,
      n.asset ?? "",
      n.session ?? "",
      ...n.tags,
      ...n.parts.flatMap((p) => [p.title, p.notes]),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });
}

/** A part with nothing in it is dropped on save. */
export const cleanParts = (parts: NoticeInput["parts"]) =>
  parts.filter((p) => p.title.trim() !== "" || p.notes.trim() !== "" || p.images.length > 0);
