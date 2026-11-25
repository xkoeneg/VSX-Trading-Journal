import { describe, expect, it } from "vitest";
import { profileFromRow, profileToRow, type ProfileRow } from "@/lib/supabase/profile-mappers";
import { DEFAULT_USER_PROFILE } from "@/types/profile";

const row: ProfileRow = {
  display_name: "Leo",
  avatar_kind: "photo",
  avatar_preset: "crown",
  avatar_path: "u1/a.jpg",
  hide_email: true,
};

describe("profile mappers", () => {
  it("gives a new user the defaults", () => {
    expect(profileFromRow(null)).toEqual(DEFAULT_USER_PROFILE);
  });

  it("reads a saved row", () => {
    expect(profileFromRow(row)).toEqual({
      displayName: "Leo",
      avatarKind: "photo",
      avatarPreset: "crown",
      avatarPath: "u1/a.jpg",
      hideEmail: true,
    });
  });

  it("falls back to the preset when the photo is missing or the preset is unknown", () => {
    const read = profileFromRow({ ...row, avatar_path: null, avatar_preset: "dragon" });
    expect(read.avatarKind).toBe("preset");
    expect(read.avatarPreset).toBe("hoodie");
  });

  it("writes only what changed", () => {
    expect(profileToRow({ hideEmail: false })).toEqual({ hide_email: false });
    expect(profileToRow({ displayName: null, avatarPath: null })).toEqual({
      display_name: null,
      avatar_path: null,
    });
  });
});
