import { describe, expect, it } from "vitest";
import {
  ALL_NOTES,
  FAVORITES,
  RECENTLY_DELETED,
  allTagsOf,
  buildFolderTree,
  cleanFolderName,
  countInFolder,
  folderColorOf,
  isoToLocalInput,
  localInputToIso,
  isInFolder,
  newNoteFields,
  notebookStats,
  readingMinutes,
  renamePath,
  reorderFolders,
  tagSuggestions,
  visibleNotes,
} from "@/lib/notebook";
import type { NotebookEntry, NotebookFolder } from "@/types/notebook";

const note = (id: string, over: Partial<NotebookEntry> = {}): NotebookEntry => ({
  id,
  title: id,
  body: "",
  folder: "",
  tags: [],
  color: "none",
  reminderAt: null,
  pinned: false,
  favorite: false,
  deletedAt: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  ...over,
});
const folder = (
  name: string,
  position = 0,
  over: Partial<NotebookFolder> = {},
): NotebookFolder => ({
  id: name,
  name,
  color: "none",
  position,
  deletedAt: null,
  ...over,
});
const base = { search: "", tag: null, sort: "updated" as const, deletedFolders: [] as string[] };

describe("folders", () => {
  it("nests a '/' name and makes up a missing parent", () => {
    const tree = buildFolderTree([folder("Trading/Setups", 0), folder("Life", 1)]);
    expect(tree.map((n) => n.fullPath)).toEqual(["Trading", "Life"]);
    expect(tree[0]?.children.map((n) => n.fullPath)).toEqual(["Trading/Setups"]);
  });
  it("cleans names and matches sub-folders", () => {
    expect(cleanFolderName(" Trading / Setups /")).toBe("Trading/Setups");
    expect(isInFolder("Trading/Setups", "Trading")).toBe(true);
    expect(isInFolder("Trading2", "Trading")).toBe(false);
  });
  it("keeps a picked colour and gives a steady one otherwise", () => {
    const fs = [folder("A", 0, { color: "blue" }), folder("B")];
    expect(folderColorOf("A", fs)).toBe("blue");
    expect(folderColorOf("B", fs)).toBe(folderColorOf("B", fs));
    expect(folderColorOf("B", fs)).not.toBe("none");
  });
  it("reorders only among siblings and returns what changed", () => {
    const fs = [folder("A", 0), folder("B", 1), folder("C", 2), folder("A/x", 0)];
    const changed = reorderFolders(fs, "C", "A");
    expect(changed.map((f) => [f.name, f.position])).toEqual([
      ["C", 0],
      ["A", 1],
      ["B", 2],
    ]);
    expect(reorderFolders(fs, "A/x", "B")).toEqual([]);
  });
});

describe("visibleNotes", () => {
  const list = [
    note("old", { updatedAt: "2026-11-01T00:00:00.000Z" }),
    note("new", { updatedAt: "2026-11-05T00:00:00.000Z", folder: "Trading/Setups", tags: ["fvg"] }),
    note("pin", { pinned: true, favorite: true, updatedAt: "2026-10-01T00:00:00.000Z" }),
    note("gone", { deletedAt: "2026-11-06T00:00:00.000Z" }),
    note("infolder", { folder: "Dead", deletedAt: "2026-11-06T00:00:00.000Z" }),
  ];
  it("shows pinned first, then newest", () => {
    expect(visibleNotes(list, { ...base, view: ALL_NOTES }).map((n) => n.id)).toEqual([
      "pin",
      "new",
      "old",
    ]);
  });
  it("filters favorites, folders (with sub-folders) and tags", () => {
    expect(visibleNotes(list, { ...base, view: FAVORITES }).map((n) => n.id)).toEqual(["pin"]);
    expect(visibleNotes(list, { ...base, view: "Trading" }).map((n) => n.id)).toEqual(["new"]);
    expect(visibleNotes(list, { ...base, view: ALL_NOTES, tag: "fvg" }).map((n) => n.id)).toEqual([
      "new",
    ]);
  });
  it("searches titles, bodies and tags", () => {
    const l = [
      note("a", { body: "<p>London sweep</p>" }),
      note("b", { tags: ["Sweep"] }),
      note("c"),
    ];
    expect(
      visibleNotes(l, { ...base, view: ALL_NOTES, search: "sweep" })
        .map((n) => n.id)
        .sort(),
    ).toEqual(["a", "b"]);
  });
  it("lists trashed notes, but not those inside a trashed folder", () => {
    const ids = visibleNotes(list, {
      ...base,
      view: RECENTLY_DELETED,
      deletedFolders: ["Dead"],
    }).map((n) => n.id);
    expect(ids).toEqual(["gone"]);
  });
  it("sorts by title", () => {
    const l = [note("b"), note("a")];
    expect(visibleNotes(l, { ...base, view: ALL_NOTES, sort: "title" }).map((n) => n.id)).toEqual([
      "a",
      "b",
    ]);
  });
});

describe("helpers", () => {
  it("counts live notes in a folder and its sub-folders", () => {
    const l = [
      note("a", { folder: "T" }),
      note("b", { folder: "T/x" }),
      note("c", { folder: "T", deletedAt: "x" }),
    ];
    expect(countInFolder(l, "T")).toBe(2);
  });
  it("lists tags once, A to Z, from live notes", () => {
    const l = [
      note("a", { tags: ["b", "a"] }),
      note("b", { tags: ["a"] }),
      note("c", { tags: ["z"], deletedAt: "x" }),
    ];
    expect(allTagsOf(l)).toEqual(["a", "b"]);
  });
  it("files a new note under the open folder, not under a smart view", () => {
    expect(newNoteFields("Trading").folder).toBe("Trading");
    expect(newNoteFields(FAVORITES).folder).toBe("");
  });
  it("suggests tags not on the note yet", () => {
    expect(tagSuggestions(["fvg", "ob", "mss"], ["ob"], "")).toEqual(["fvg", "mss"]);
    expect(tagSuggestions(["fvg", "ob"], [], "F")).toEqual(["fvg"]);
  });
});

describe("reminder time", () => {
  it("round-trips through the local input format", () => {
    const iso = new Date(2026, 10, 19, 14, 30).toISOString();
    expect(isoToLocalInput(iso)).toBe("2026-11-19T14:30");
    expect(localInputToIso("2026-11-19T14:30")).toBe(iso);
    expect(isoToLocalInput(null)).toBe("");
    expect(localInputToIso("")).toBeNull();
    expect(localInputToIso("nope")).toBeNull();
  });
});

describe("notebookStats", () => {
  it("counts live notes, this week's edits, words and reminders", () => {
    const now = new Date("2026-11-20T00:00:00.000Z").getTime();
    const l = [
      note("a", {
        body: "<p>one two three</p>",
        updatedAt: "2026-11-19T00:00:00.000Z",
        reminderAt: "2026-11-25T00:00:00.000Z",
      }),
      note("b", { updatedAt: "2026-10-01T00:00:00.000Z", reminderAt: "2026-11-01T00:00:00.000Z" }),
      note("c", { deletedAt: "x", reminderAt: "2026-11-25T00:00:00.000Z" }),
    ];
    expect(notebookStats(l, now)).toEqual({
      notes: 2,
      thisWeek: 1,
      words: 3,
      upcoming: 1,
      overdue: 1,
    });
  });
  it("estimates reading time", () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(1000)).toBe(5);
  });
});

describe("renamePath", () => {
  it("renames the folder and everything under it, and nothing else", () => {
    expect(renamePath("Trading", "Trading", "Markets")).toBe("Markets");
    expect(renamePath("Trading/Setups", "Trading", "Markets")).toBe("Markets/Setups");
    expect(renamePath("Trading2", "Trading", "Markets")).toBe("Trading2");
    expect(renamePath("Life", "Trading", "Markets")).toBe("Life");
  });
});
