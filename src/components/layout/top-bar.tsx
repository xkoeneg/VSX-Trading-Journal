import { useState } from "react";
import { Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AccountSelector } from "@/features/accounts/account-selector";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NotificationBell } from "@/features/notifications/notification-bell";
import { ImportTradesDialog } from "@/features/trades/import-trades-dialog";
import { TradeDialog } from "@/features/trades/trade-dialog";

/**
 * In the Windows app the window has no title bar; its three buttons (minimize, maximize, close) sit
 * at the right end of this row, after a divider, so the bar keeps 144 px free on its right
 * (`data-vsx-app` is set on <html> by the app, see src-tauri/src/window_frame.js, which also
 * places the buttons at top 16 px = the middle of this 64 px bar).
 */
export function TopBar() {
  const [newTradeOpen, setNewTradeOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/60 px-4 backdrop-blur-xl md:px-6 [html[data-vsx-app]_&]:pr-36">
      <SidebarTrigger />
      <AccountSelector />
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <NotificationBell />
        <Button
          variant="outline"
          size="sm"
          className="hidden bg-card sm:inline-flex"
          onClick={() => setImportOpen(true)}
        >
          <Upload className="size-4" /> Import
        </Button>
        <Button size="sm" className="glow-profit" onClick={() => setNewTradeOpen(true)}>
          <Plus className="size-4" /> New trade
        </Button>
        <TradeDialog open={newTradeOpen} onOpenChange={setNewTradeOpen} />
        <ImportTradesDialog open={importOpen} onOpenChange={setImportOpen} />
      </div>
    </header>
  );
}
