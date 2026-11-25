import { toast } from "sonner";
import { SegmentedControl } from "@/components/common/segmented-control";
import { SettingRow } from "@/components/common/setting-row";
import { Switch } from "@/components/ui/switch";
import { LEAD_MINUTES, RECAP_HOURS, type NotificationSettings } from "@/lib/notification-settings";
import { formatResetHour } from "@/lib/account";
import { useNotificationSettings } from "@/providers/use-notification-settings";

/** The switches whose only job is on / off. */
const SWITCHES: {
  key: "news" | "sessions" | "recap" | "breach" | "limits";
  label: string;
  description: string;
}[] = [
  {
    key: "news",
    label: "High impact news",
    description: "Today's red folders, and a heads-up before each",
  },
  { key: "sessions", label: "Sessions & killzones", description: "A heads-up before they start" },
  { key: "recap", label: "Daily recap", description: "Your day's trades and P&L" },
  { key: "breach", label: "Rule breach alert", description: "When a trade breaks your rules" },
  {
    key: "limits",
    label: "Account limits",
    description: "At 80% of the daily loss limit or max drawdown",
  },
];

/** Asks the browser for permission; true when desktop notifications can be shown. */
async function allowDesktop(): Promise<boolean> {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  return (await Notification.requestPermission()) === "granted";
}

/** Settings → Appearance & Privacy → Notifications: what shows in the bell and pops up. */
export function NotificationsSection() {
  const [settings, update] = useNotificationSettings();

  async function toggleDesktop(on: boolean) {
    if (!on) return update({ desktop: false });
    if (await allowDesktop()) return update({ desktop: true });
    toast.error("The browser is blocking notifications. Allow them for this site, then try again.");
  }

  return (
    <section className="grid gap-3">
      <div>
        <h3 className="text-sm font-semibold">Notifications</h3>
        <p className="text-xs text-muted-foreground">
          Shown in the bell, and as a pop-up while the app is open.
        </p>
      </div>

      {SWITCHES.map((s) => (
        <div key={s.key} className="grid gap-3">
          <SettingRow id={`notif-${s.key}`} label={s.label} description={s.description}>
            <Switch
              id={`notif-${s.key}`}
              checked={settings[s.key]}
              onCheckedChange={(on) => update({ [s.key]: on })}
            />
          </SettingRow>
          {s.key === "news" && settings.news && (
            <SettingRow
              id="notif-news-currency"
              label="News currency"
              description="Which red folders count"
            >
              <SegmentedControl
                options={[
                  { value: "USD", label: "USD" },
                  { value: "all", label: "All" },
                ]}
                value={settings.newsCurrency}
                onChange={(newsCurrency) => update({ newsCurrency })}
              />
            </SettingRow>
          )}
          {s.key === "recap" && settings.recap && (
            <SettingRow id="notif-recap-hour" label="Recap time" description="Philippine time">
              <SegmentedControl
                options={RECAP_HOURS.map((h) => ({
                  value: String(h),
                  label: formatResetHour(h).replace(":00", ""),
                }))}
                value={String(settings.recapHour)}
                onChange={(h) =>
                  update({ recapHour: Number(h) as NotificationSettings["recapHour"] })
                }
              />
            </SettingRow>
          )}
        </div>
      ))}

      {(settings.news || settings.sessions) && (
        <SettingRow id="notif-lead" label="Heads-up time" description="How early news and sessions">
          <SegmentedControl
            options={LEAD_MINUTES.map((m) => ({ value: String(m), label: `${m}m` }))}
            value={String(settings.lead)}
            onChange={(m) => update({ lead: Number(m) as NotificationSettings["lead"] })}
          />
        </SettingRow>
      )}

      <SettingRow
        id="notif-desktop"
        label="Desktop alerts"
        description="Also notify when this tab is in the background"
      >
        <Switch
          id="notif-desktop"
          checked={settings.desktop}
          onCheckedChange={(on) => void toggleDesktop(on)}
        />
      </SettingRow>
    </section>
  );
}
