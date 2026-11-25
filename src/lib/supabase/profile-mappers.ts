import { AVATAR_IDS, DEFAULT_USER_PROFILE, type AvatarId, type UserProfile } from "@/types/profile";

/** One row of `user_profile` (the user's single profile). `user_id` is filled in by the database. */
export interface ProfileRow {
  display_name: string | null;
  avatar_kind: string;
  avatar_preset: string;
  avatar_path: string | null;
  hide_email: boolean;
}

/** A preset this version doesn't know shows as the default instead of breaking the page. */
const presetOf = (value: string): AvatarId =>
  (AVATAR_IDS as readonly string[]).includes(value)
    ? (value as AvatarId)
    : DEFAULT_USER_PROFILE.avatarPreset;

export const profileFromRow = (row: ProfileRow | null): UserProfile =>
  row === null
    ? DEFAULT_USER_PROFILE
    : {
        displayName: row.display_name,
        // A "photo" without a file behind it is just the preset.
        avatarKind: row.avatar_kind === "photo" && row.avatar_path !== null ? "photo" : "preset",
        avatarPreset: presetOf(row.avatar_preset),
        avatarPath: row.avatar_path,
        hideEmail: row.hide_email,
      };

/** Only what changed is written, so saving one thing never overwrites another. */
export function profileToRow(change: Partial<UserProfile>): Partial<ProfileRow> {
  const row: Partial<ProfileRow> = {};
  if (change.displayName !== undefined) row.display_name = change.displayName;
  if (change.avatarKind !== undefined) row.avatar_kind = change.avatarKind;
  if (change.avatarPreset !== undefined) row.avatar_preset = change.avatarPreset;
  if (change.avatarPath !== undefined) row.avatar_path = change.avatarPath;
  if (change.hideEmail !== undefined) row.hide_email = change.hideEmail;
  return row;
}
