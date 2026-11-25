import { describe, expect, it } from "vitest";
import { shareFromJson, viewerSnapshotFromJson } from "@/lib/supabase/share-mappers";

const row = {
  id: "t1",
  trade_number: 4,
  symbol: "NAS100",
  side: "Short",
  session: "NY",
  setups: ["Breaker"],
  rules: "broken",
  opened_at: "2026-11-02T14:00:00Z",
  closed_at: null,
  r: -1,
  outcome: "Loss",
  pnl: null,
  risk: null,
  account: null,
  shot: "u/exec.png",
};

describe("shareFromJson", () => {
  it("reads the owner's codes", () => {
    expect(shareFromJson({ investorCode: "AAAA2222", friendCode: null, hasMaster: true })).toEqual({
      investorCode: "AAAA2222",
      friendCode: null,
      hasMaster: true,
    });
  });

  it("reads anything unexpected as nothing shared", () => {
    expect(shareFromJson(null)).toEqual({ investorCode: null, friendCode: null, hasMaster: false });
  });
});

describe("viewerSnapshotFromJson", () => {
  it("maps a friend's snapshot", () => {
    const snap = viewerSnapshotFromJson({
      role: "friend",
      owner: { name: "Leo", avatarKind: "preset", avatarPreset: "suit", avatarPath: null },
      trades: [row],
    });
    expect(snap?.role).toBe("friend");
    expect(snap?.owner).toEqual({
      name: "Leo",
      avatarKind: "preset",
      avatarPreset: "suit",
      avatarPath: null,
    });
    expect(snap?.trades[0]).toMatchObject({
      tradeNumber: 4,
      side: "Short",
      r: -1,
      outcome: "Loss",
      pnl: null,
    });
  });

  it("never carries anything outside the preview", () => {
    const snap = viewerSnapshotFromJson({
      role: "investor",
      owner: { name: "Leo", avatarKind: "photo", avatarPreset: "hoodie", avatarPath: "u/me.jpg" },
      trades: [{ ...row, confluences: ["secret"], notes: "private", lessons: "private" }],
    });
    expect(Object.keys(snap?.trades[0] ?? {})).not.toContain("notes");
    expect(Object.keys(snap?.trades[0] ?? {})).not.toContain("confluences");
    for (const key of ["session", "setups", "rules", "mistakes"]) {
      expect(Object.keys(snap?.trades[0] ?? {})).not.toContain(key);
    }
    expect(snap?.owner.avatarKind).toBe("photo");
  });

  it("carries the one Execution/Result picture path, and null when there is none", () => {
    const snap = viewerSnapshotFromJson({
      role: "friend",
      owner: { name: "Leo", avatarKind: "preset", avatarPreset: "suit", avatarPath: null },
      trades: [row, { ...row, id: "t2", shot: null }, { ...row, id: "t3", shot: 5 }],
    });
    expect(snap?.trades.map((t) => t.shot)).toEqual(["u/exec.png", null, null]);
  });

  it("drops a photo without a file and trades it can't read", () => {
    const snap = viewerSnapshotFromJson({
      role: "friend",
      owner: { name: "Leo", avatarKind: "photo", avatarPreset: "nope", avatarPath: null },
      trades: [row, { id: "bad" }, "junk"],
    });
    expect(snap?.owner.avatarKind).toBe("preset");
    expect(snap?.owner.avatarPreset).toBe("hoodie");
    expect(snap?.trades).toHaveLength(1);
  });

  it("is null for a wrong passcode (the database sends null) or a strange shape", () => {
    expect(viewerSnapshotFromJson(null)).toBeNull();
    expect(viewerSnapshotFromJson({ role: "admin", owner: {}, trades: [] })).toBeNull();
  });
});
