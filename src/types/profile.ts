/** The static placeholder profile (`@/data/mock`): what shows until the user saves their own. */
export interface Profile {
  displayName: string;
  email: string;
  timezone: string;
  memberSince: string;
  streakDays: number;
}

/** The six collection avatars (drawn in `components/common/trader-avatar.tsx`). */
export const AVATAR_IDS = ["hoodie", "suit", "headset", "cap", "beanie", "crown"] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

/** A collection avatar, or the user's own uploaded photo. */
export type AvatarKind = "preset" | "photo";

/** What the user saved about themselves (the `user_profile` row). */
export interface UserProfile {
  /** null = never set, the app then shows the placeholder name. */
  displayName: string | null;
  avatarKind: AvatarKind;
  avatarPreset: AvatarId;
  /** Path of the photo in the private `profile-photos` bucket. */
  avatarPath: string | null;
  hideEmail: boolean;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  displayName: null,
  avatarKind: "preset",
  avatarPreset: "hoodie",
  avatarPath: null,
  hideEmail: false,
};
