import { describe, expect, it } from "vitest";
import {
  categoryColor,
  categoryTabs,
  cleanRules,
  entryCodes,
  filterWiki,
  missingConcepts,
  relatedEntries,
  summaryLine,
} from "@/lib/wiki";
import type { WikiEntry } from "@/types/wiki";

const entry = (id: string, over: Partial<WikiEntry> = {}): WikiEntry => ({
  id,
  title: id,
  category: "PD Arrays",
  content: "",
  contextNotes: "",
  keyRules: [],
  bestSession: "",
  timeframe: "",
  images: [],
  related: [],
  pinned: false,
  position: 0,
  createdAt: "2026-11-01T00:00:00.000Z",
  ...over,
});

describe("entryCodes", () => {
  it("counts per category in the order concepts were added", () => {
    const list = [
      entry("b", { createdAt: "2026-11-02T00:00:00.000Z" }),
      entry("a", { createdAt: "2026-11-01T00:00:00.000Z" }),
      entry("c", { category: "Terminology", createdAt: "2026-11-03T00:00:00.000Z" }),
      entry("d", { category: "My Model", createdAt: "2026-11-04T00:00:00.000Z" }),
    ];
    const codes = entryCodes(list);
    expect(codes.get("a")).toBe("PD·01");
    expect(codes.get("b")).toBe("PD·02");
    expect(codes.get("c")).toBe("TM·01");
    expect(codes.get("d")).toBe("GN·01");
  });
});

describe("filterWiki", () => {
  const list = [
    entry("zebra", { content: "imbalance" }),
    entry("apple", { category: "Terminology", keyRules: ["wait for NY open"] }),
    entry("mango", { pinned: true }),
  ];
  it("puts pinned first, then A to Z", () => {
    expect(filterWiki(list, "All", "").map((e) => e.id)).toEqual(["mango", "apple", "zebra"]);
  });
  it("filters by category and searches rules and definitions", () => {
    expect(filterWiki(list, "Terminology", "").map((e) => e.id)).toEqual(["apple"]);
    expect(filterWiki(list, "All", "ny open").map((e) => e.id)).toEqual(["apple"]);
    expect(filterWiki(list, "All", "imbalance")).toHaveLength(1);
  });
});

describe("categories", () => {
  it("lists the built-in four first, then custom ones A to Z", () => {
    const tabs = categoryTabs([entry("a", { category: "Zed" }), entry("b", { category: "Alpha" })]);
    expect(tabs).toEqual([
      "PD Arrays",
      "Market Structure",
      "Terminology",
      "Execution Models",
      "Alpha",
      "Zed",
    ]);
  });
  it("always gives a category the same colour", () => {
    expect(categoryColor("PD Arrays")).toBe("blue");
    expect(categoryColor("My Model")).toBe(categoryColor("My Model"));
  });
});

describe("links and imports", () => {
  it("shows links from both sides without doubles", () => {
    const a = entry("a", { related: ["b"] });
    const b = entry("b", { related: ["a"] });
    const c = entry("c", { related: ["a"] });
    expect(relatedEntries(a, [a, b, c]).map((e) => e.id)).toEqual(["b", "c"]);
  });
  it("skips concepts the library already has, ignoring case", () => {
    const std = [
      {
        title: "Order Block",
        category: "PD Arrays",
        content: "",
        keyRules: [],
        bestSession: "",
        timeframe: "",
      },
      {
        title: "Killzone",
        category: "Terminology",
        content: "",
        keyRules: [],
        bestSession: "",
        timeframe: "",
      },
    ];
    expect(
      missingConcepts([entry("x", { title: "order block " })], std).map((c) => c.title),
    ).toEqual(["Killzone"]);
  });
  it("drops empty criteria", () => {
    expect(cleanRules([" a ", "", "  "])).toEqual(["a"]);
  });
});

describe("summaryLine", () => {
  it("keeps the first sentence and cuts long ones", () => {
    expect(summaryLine("A gap. Price returns to it.")).toBe("A gap.");
    expect(summaryLine("x".repeat(200), 20)).toHaveLength(20);
    expect(summaryLine("  ")).toBe("");
  });
});
