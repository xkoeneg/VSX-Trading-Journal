import { describe, expect, it } from "vitest";
import { cleanParts, filterNotices, noticeImagePaths } from "@/lib/notices";
import type { MarketNotice } from "@/types/notices";

const notice = (id: string, over: Partial<MarketNotice> = {}): MarketNotice => ({
  id,
  type: "insight",
  title: id,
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
  position: 0,
  createdAt: "2026-11-01T00:00:00Z",
  ...over,
});

describe("filterNotices", () => {
  const list = [
    notice("sweep", { asset: "NQ Futures", session: "London" }),
    notice("chase", { type: "mistake", tags: ["FOMO"] }),
  ];
  it("filters by type", () => {
    expect(filterNotices(list, "mistake", "").map((n) => n.id)).toEqual(["chase"]);
    expect(filterNotices(list, "all", "")).toHaveLength(2);
  });
  it("searches titles, assets, sessions and tags", () => {
    expect(filterNotices(list, "all", "nq london").map((n) => n.id)).toEqual(["sweep"]);
    expect(filterNotices(list, "all", "fomo").map((n) => n.id)).toEqual(["chase"]);
    expect(filterNotices(list, "all", "zzz")).toHaveLength(0);
  });
});

describe("pictures and parts", () => {
  it("lists the charts and every part's pictures", () => {
    const n = notice("a", {
      images: ["1.png"],
      parts: [{ id: "p", title: "", notes: "", images: ["2.png", "3.png"] }],
    });
    expect(noticeImagePaths(n)).toEqual(["1.png", "2.png", "3.png"]);
  });
  it("drops empty parts", () => {
    const empty = { id: "e", title: " ", notes: "", images: [] };
    const full = { id: "f", title: "Setup", notes: "", images: [] };
    expect(cleanParts([empty, full])).toEqual([full]);
  });
});
