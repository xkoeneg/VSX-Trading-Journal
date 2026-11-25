import { useState } from "react";
import { ChevronDown, LogOut, Settings, User, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/common/brand-mark";
import { UserAvatar } from "@/components/common/user-avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSidebar } from "@/components/ui/sidebar";
import { siteConfig } from "@/config/site";
import { ProfileDialog } from "@/features/settings/profile-dialog";
import { SettingsDialog } from "@/features/settings/settings-dialog";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useProfile } from "@/providers/use-profile";

const MENU_ITEM =
  "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors";

const TONE = {
  default:
    "hover:bg-muted/60 hover:text-foreground focus-visible:bg-muted/60 focus-visible:text-foreground",
  loss: "hover:bg-loss/10 hover:text-loss focus-visible:bg-loss/10 focus-visible:text-loss",
} as const;

const AVATAR = "size-8 rounded-lg ring-1 ring-border";

/**
 * One line of the menu. The icon sits in a 32px slot (the same width as the avatar above it), so the
 * icons line up under the avatar and the labels line up under the name.
 */
function MenuItem({
  icon: Icon,
  label,
  tone = "default",
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  tone?: keyof typeof TONE | undefined;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className={cn(MENU_ITEM, TONE[tone])}>
      <span className="grid w-8 shrink-0 place-items-center">
        <Icon className="size-4" />
      </span>
      {label}
    </button>
  );
}

/**
 * The logo at the top of the sidebar → popover with Profile / Settings / Sign
 * out. The button is always full width and never changes size in one jump: only its padding (8px →
 * 2px) is animated, at the same speed as the sidebar's width, so the logo glides into the 48px
 * rail (a 32px logo in 2px + 32px + 2px) instead of racing ahead of it. The name, tagline and
 * chevron (pointing down, turned up while the menu is open) just fade and are clipped. Driven by CSS from the sidebar's own state, so a phone's sheet
 * is never affected.
 *
 * The menu opens right under the button, as wide as the button (like the account filter), so it
 * stays close to what opened it. Only the icon rail has no room for that, so there it opens to the
 * right. The person's avatar, name and email sit in the menu's header; every row shares one left edge and one icon / label column.
 */
export function ProfileMenu() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { signOut } = useAuth();
  const me = useProfile();
  const { state, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  /** Closes the menu first, so it never stays open behind the window it opens. */
  const choose = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <>
      <Popover open={menuOpen} onOpenChange={setMenuOpen}>
        <PopoverTrigger asChild>
          <button
            aria-label="Profile menu"
            className="group/profile flex w-full items-center gap-3 overflow-hidden rounded-xl p-2 text-left ring-1 ring-transparent transition-[padding,background-color,box-shadow] duration-200 ease-linear hover:bg-sidebar-accent/50 hover:ring-sidebar-border group-data-[collapsible=icon]:p-0.5"
          >
            <BrandMark size="sm" className="shrink-0 shadow-[0_0_24px_-6px_var(--primary)]" />
            <div className="min-w-0 flex-1 leading-tight whitespace-nowrap transition-opacity duration-150 group-data-[collapsible=icon]:opacity-0">
              <div className="truncate text-sm font-semibold tracking-tight">
                {siteConfig.shortName}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">{siteConfig.tagline}</div>
            </div>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground/60 transition-[opacity,color,transform] duration-150 group-hover/profile:text-foreground group-data-[collapsible=icon]:opacity-0 group-data-[state=open]/profile:rotate-180" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          side={collapsed ? "right" : "bottom"}
          align="start"
          sideOffset={collapsed ? 12 : 8}
          className={cn(
            "rounded-xl p-1.5",
            collapsed ? "w-56" : "w-[var(--radix-popover-trigger-width)]",
          )}
        >
          <div className="flex items-center gap-3 px-2.5 py-2">
            <UserAvatar
              kind={me.avatarKind}
              preset={me.avatarPreset}
              photoUrl={me.photoUrl}
              className={AVATAR}
            />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold tracking-tight">{me.displayName}</div>
              {me.email !== null && (
                <div className="truncate text-[11px] text-muted-foreground">{me.email}</div>
              )}
            </div>
          </div>
          <div role="separator" className="-mx-1.5 my-1.5 h-px bg-border" />
          <MenuItem icon={User} label="Profile" onClick={choose(() => setProfileOpen(true))} />
          <MenuItem
            icon={Settings}
            label="Settings"
            onClick={choose(() => setSettingsOpen(true))}
          />
          <MenuItem
            icon={LogOut}
            label="Sign out"
            tone="loss"
            onClick={choose(() => void signOut())}
          />
        </PopoverContent>
      </Popover>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
    </>
  );
}
