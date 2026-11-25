import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  regenerateShareCode,
  revokeShareCode,
  saveMasterPassword,
} from "@/lib/supabase/share-queries";
import { masterKey, masterQuery, shareKey, shareQuery } from "@/lib/supabase/share-query-options";
import { useUser } from "@/providers/auth-provider";
import { EMPTY_SHARE, type ShareRole, type ShareSettings } from "@/types/share";

const FIELD = { investor: "investorCode", friend: "friendCode" } as const;

/**
 * The owner's sharing settings: the Investor and Friend passcodes and whether the master password
 * is set (and the master password itself, to view it). Unlike most lists, these save first and show after (a code only exists once the
 * database made it), so each action resolves when done and throws when it failed.
 */
export function useShare() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const key = useMemo(() => shareKey(userId), [userId]);
  const masterCacheKey = useMemo(() => masterKey(userId), [userId]);
  const { data = EMPTY_SHARE, isPending, isError } = useQuery(shareQuery(userId));
  const { data: master = null } = useQuery(masterQuery(userId));

  const patch = useCallback(
    (change: Partial<ShareSettings>) =>
      queryClient.setQueryData<ShareSettings>(key, (prev) => ({
        ...(prev ?? EMPTY_SHARE),
        ...change,
      })),
    [queryClient, key],
  );

  const regenerate = useCallback(
    async (role: ShareRole) => {
      const code = await regenerateShareCode(role);
      patch({ [FIELD[role]]: code });
      return code;
    },
    [patch],
  );

  const turnOff = useCallback(
    async (role: ShareRole) => {
      await revokeShareCode(role);
      patch({ [FIELD[role]]: null });
    },
    [patch],
  );

  const setMaster = useCallback(
    async (password: string) => {
      await saveMasterPassword(password);
      patch({ hasMaster: true });
      queryClient.setQueryData<string | null>(masterCacheKey, password);
    },
    [patch, queryClient, masterCacheKey],
  );

  /** `master` = the saved master password to show (null: none saved that can be shown). */
  return { ...data, master, loading: isPending, failed: isError, regenerate, turnOff, setMaster };
}
