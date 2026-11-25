import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { profile as placeholder } from "@/data/mock";
import { saveUserProfile } from "@/lib/supabase/profile-queries";
import { profileKey, profileQuery } from "@/lib/supabase/profile-query-options";
import { removeProfilePhotoQuietly, uploadProfilePhoto } from "@/lib/supabase/profile-storage";
import { useUser } from "@/providers/auth-provider";
import { useProfilePhotoUrl } from "@/providers/use-profile-photo-url";
import { useWriter } from "@/providers/use-writer";
import { DEFAULT_USER_PROFILE, type UserProfile } from "@/types/profile";

/**
 * Who the user is: the name and picture they saved, with the placeholder name until they save one.
 * `save` shows the change at once and writes it in the background; a new `photo` is uploaded first
 * (it throws when that fails, so the form can say so), and the photo it replaces is deleted.
 */
export function useProfile() {
  const user = useUser();
  const userId = user.id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const key = useMemo(() => profileKey(userId), [userId]);
  const { data: saved = DEFAULT_USER_PROFILE } = useQuery(profileQuery(userId));
  const photoUrl = useProfilePhotoUrl(saved.avatarPath);

  const save = useCallback(
    async (change: Partial<UserProfile>, photo: Blob | null = null) => {
      const old = saved.avatarPath;
      let next = change;
      if (photo !== null) {
        const avatarPath = await uploadProfilePhoto(userId, photo);
        next = { ...change, avatarKind: "photo", avatarPath };
      } else if (change.avatarKind === "preset") {
        next = { ...change, avatarPath: null }; // a preset replaces the photo
      }
      const gone = old !== null && next.avatarPath !== undefined && next.avatarPath !== old;
      queryClient.setQueryData<UserProfile>(key, (prev) => ({
        ...(prev ?? DEFAULT_USER_PROFILE),
        ...next,
      }));
      write(
        async () => {
          await saveUserProfile(next);
          if (gone && old !== null) await removeProfilePhotoQuietly(old);
        },
        "Couldn't save your profile",
        [key],
      );
    },
    [saved.avatarPath, userId, queryClient, key, write],
  );

  const name = saved.displayName?.trim() ?? "";
  return {
    ...saved,
    displayName: name === "" ? placeholder.displayName : name,
    /** The name as saved (null = never set), for the edit box. */
    savedName: saved.displayName,
    /** The sign-in email, or null when the user hides it. */
    email: saved.hideEmail ? null : (user.email ?? null),
    photoUrl,
    save,
  };
}
