import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  parseNotificationSettings,
  serializeNotificationSettings,
  type NotificationSettings,
} from "@/lib/notification-settings";
import { NOTIFICATIONS_EVENT, NOTIFICATIONS_KEY, rememberPreference } from "@/lib/preferences";

function load(): NotificationSettings {
  try {
    return parseNotificationSettings(window.localStorage.getItem(NOTIFICATIONS_KEY));
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

/**
 * Which notifications are on. Remembered with your account (this browser keeps a copy) and kept in
 * step between the bell and the Settings window, and after a sync or a restore.
 */
export function useNotificationSettings(): [
  NotificationSettings,
  (change: Partial<NotificationSettings>) => void,
] {
  const [settings, setSettings] = useState(load);

  useEffect(() => {
    const sync = () => setSettings(load());
    window.addEventListener(NOTIFICATIONS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NOTIFICATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((change: Partial<NotificationSettings>) => {
    const next = { ...load(), ...change };
    setSettings(next);
    rememberPreference(NOTIFICATIONS_KEY, serializeNotificationSettings(next));
    window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
  }, []);

  return [settings, update];
}
