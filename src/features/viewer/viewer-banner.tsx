import { Eye, LoaderCircle, RefreshCw, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { useViewerTheme } from "@/features/viewer/use-viewer-theme";
import type { ShareRole } from "@/types/share";

const ROLE_LABEL: Record<ShareRole, string> = { investor: "Investor view", friend: "Friend view" };

/** The strip on top of the viewer page: whose journal, which view, theme, refresh and exit. */
export function ViewerBanner({
  name,
  role,
  refreshing,
  onRefresh,
  onExit,
}: {
  name: string;
  role: ShareRole;
  refreshing: boolean;
  onRefresh: () => void;
  onExit: () => void;
}) {
  const viewerTheme = useViewerTheme();
  return (
    <div className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b bg-background/95 px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary">
          <Eye className="size-4" />
        </span>
        <p className="min-w-0 truncate text-sm text-muted-foreground">
          Viewing <span className="font-semibold text-foreground">{name}’s</span> journal
          <span className="hidden sm:inline"> · read-only</span>
        </p>
        <Badge variant="outline" className="shrink-0 bg-card px-2 py-0 text-[10px] uppercase">
          {ROLE_LABEL[role]}
        </Badge>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle value={viewerTheme.theme} onChange={viewerTheme.setTheme} />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Refresh"
          title="Refresh"
          disabled={refreshing}
          onClick={onRefresh}
        >
          {refreshing ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
        <Button type="button" variant="outline" size="sm" className="bg-card" onClick={onExit}>
          <X className="size-4" /> Exit<span className="hidden sm:inline"> preview</span>
        </Button>
      </div>
    </div>
  );
}
