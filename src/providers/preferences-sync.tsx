import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  PREFERENCE_CHANGED,
  readLocalPreferences,
  samePreferences,
  writeLocalPreferences,
  type Preferences,
} from "@/lib/preferences";
import { savePreferences } from "@/lib/supabase/preferences-queries";
import { preferencesKey, preferencesQuery } from "@/lib/supabase/preferences-query-options";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";

/**
 * Keeps the small personal settings (broker time, symbol list, calendar source) in step between
 * this browser and the database. The first time the saved ones are known, what is saved wins (it
 * may come from another browser) and anything only this browser has is sent up; after that every
 * change made here is saved. Renders nothing. If the database has no `preferences` column yet
 * (`supabase/preferences.sql`), the read fails and everything stays in this browser as before.
 */
export function PreferencesSync() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const key = useMemo(() => preferencesKey(userId), [userId]);
  const { data: saved } = useQuery(preferencesQuery(userId));
  const merged = useRef(false);

  const save = useCallback(
    (next: Preferences) => {
      queryClient.setQueryData<Preferences>(key, next);
      write(() => savePreferences(next), "Couldn't save your settings", [key]);
    },
    [queryClient, key, write],
  );

  useEffect(() => {
    if (merged.current || saved === undefined) return;
    merged.current = true;
    const local = readLocalPreferences();
    const next = { ...local, ...saved };
    if (!samePreferences(next, saved)) save(next);
    if (!samePreferences(next, local)) writeLocalPreferences(next);
  }, [saved, save]);

  useEffect(() => {
    const onChange = (event: Event) => {
      if (!merged.current) return;
      const { key: changed, value } = (event as CustomEvent<{ key: string; value: string }>).detail;
      const prev = queryClient.getQueryData<Preferences>(key) ?? {};
      if (prev[changed] !== value) save({ ...prev, [changed]: value });
    };
    window.addEventListener(PREFERENCE_CHANGED, onChange);
    return () => window.removeEventListener(PREFERENCE_CHANGED, onChange);
  }, [queryClient, key, save]);

  return null;
}
