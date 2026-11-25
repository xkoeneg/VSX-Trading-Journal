import { useState } from "react";
import { Bell, HardDrive, Settings2 } from "lucide-react";
import { ModalBody } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Separator } from "@/components/ui/separator";
import { DataBackupSection } from "@/features/settings/sections/data-backup-section";
import { AppearanceSection } from "@/features/settings/sections/appearance-section";
import { NotificationsSection } from "@/features/settings/sections/notifications-section";
import { cn } from "@/lib/utils";

/** To add a settings tab or section, edit this list. */
const TABS = [
  {
    id: "general",
    label: "General",
    icon: Settings2,
    sections: [AppearanceSection],
  },
  {
    id: "backup",
    label: "Data Backup",
    icon: HardDrive,
    sections: [DataBackupSection],
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
    sections: [NotificationsSection],
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [tab, setTab] = useState<TabId>("general");
  const active = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={Settings2}
      title="Settings"
      description="Personalize your journal — theme, privacy, backups and alerts."
    >
      <ModalBody className="grid content-start gap-5 sm:grid-cols-[150px_1fr]">
        <nav className="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  tab === t.id
                    ? "bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {t.label}
              </button>
            );
          })}
        </nav>
        <Separator className="sm:hidden" />
        <div className="grid content-start gap-6">
          {active.sections.map((Section, i) => (
            <Section key={i} />
          ))}
        </div>
      </ModalBody>
    </ModalShell>
  );
}
