import { describe, expect, it } from "vitest";
import { buildBackup, parseBackup, type BackupData } from "@/lib/backup";
import { imageTypeOf, packBackupZip, unpackBackupZip } from "@/lib/backup-zip";
import { cleanPreferences, samePreferences } from "@/lib/preferences";

const empty = (): BackupData =>
  ({
    accounts: [],
    payouts: [],
    trades: [],
    screenshots: [],
    journalOptions: [],
    playbookPillars: [],
    playbookItems: [],
    playbookStrategies: [],
    playbookSettings: {},
    life: {},
    notices: [],
    wiki: [],
    notebookEntries: [],
    notebookFolders: [],
    preferences: { "vsx.broker-time": "2" },
  }) as unknown as BackupData;

describe("backup .zip", () => {
  it("carries the data and the pictures, and reads them back", () => {
    const picture = {
      kind: "trade" as const,
      path: "u1/a.png",
      bytes: new Uint8Array([1, 2, 3]),
      thumb: new Uint8Array([9]),
    };
    const photo = {
      kind: "profile" as const,
      path: "u1/p.jpg",
      bytes: new Uint8Array([7, 7]),
      thumb: null,
    };
    const zip = packBackupZip(empty(), [picture, photo]);
    const opened = unpackBackupZip(zip);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.pictures).toHaveLength(2);
    expect(opened.pictures[0]).toMatchObject({ kind: "trade", path: "u1/a.png" });
    expect(Array.from(opened.pictures[0]?.bytes ?? [])).toEqual([1, 2, 3]);
    expect(Array.from(opened.pictures[0]?.thumb ?? [])).toEqual([9]);
    expect(opened.pictures[1]?.thumb).toBeNull();
    const parsed = parseBackup(opened.text);
    expect(parsed.ok && parsed.file.data.preferences).toEqual({ "vsx.broker-time": "2" });
  });

  it("rejects things that are not a backup .zip", () => {
    expect(unpackBackupZip(new Uint8Array([1, 2, 3])).ok).toBe(false);
  });

  it("keeps a plain backup without a picture list", () => {
    expect(buildBackup(empty()).pictures).toBeUndefined();
  });

  it("knows a picture's type from its path", () => {
    expect(imageTypeOf("u/a.JPG")).toBe("image/jpeg");
    expect(imageTypeOf("u/a.webp")).toBe("image/webp");
    expect(imageTypeOf("u/a")).toBe("image/png");
  });
});

describe("preferences", () => {
  it("keeps only the known keys with text values", () => {
    expect(
      cleanPreferences({ "vsx.broker-time": "3", "vsx.other": "x", "vsx.symbol-prefs": 5 }),
    ).toEqual({ "vsx.broker-time": "3" });
    expect(cleanPreferences(null)).toEqual({});
    expect(cleanPreferences([1])).toEqual({});
  });

  it("compares two sets", () => {
    expect(samePreferences({ a: "1" }, { a: "1" })).toBe(true);
    expect(samePreferences({ a: "1" }, { a: "2" })).toBe(false);
    expect(samePreferences({ a: "1" }, {})).toBe(false);
  });
});
