import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { DEFAULT_SETTINGS } from "@/lib/supabase/playbook-mappers";
import { savePlaybookSettings } from "@/lib/supabase/playbook-queries";
import { playbookSettingsKey, playbookSettingsQuery } from "@/lib/supabase/playbook-query-options";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { PlaybookSettings } from "@/types/playbook";

/**
 * The user's one playbook settings row (layout, own creed quotes, pre-session protocol). `change`
 * takes the settings as they are NOW and returns what to change, so two quick changes in a row never
 * undo each other; only the changed fields are saved. A failed read just means "the defaults".
 */
export function usePlaybookSettings() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: settings = DEFAULT_SETTINGS } = useQuery(playbookSettingsQuery(userId));
  const key = useMemo(() => playbookSettingsKey(userId), [userId]);

  const change = useCallback(
    (decide: (current: PlaybookSettings) => Partial<PlaybookSettings>) => {
      const current = queryClient.getQueryData<PlaybookSettings>(key) ?? DEFAULT_SETTINGS;
      const patch = decide(current);
      queryClient.setQueryData<PlaybookSettings>(key, { ...current, ...patch });
      write(() => savePlaybookSettings(patch), "Couldn't save the change", [key]);
    },
    [queryClient, key, write],
  );

  return { settings, change };
}
