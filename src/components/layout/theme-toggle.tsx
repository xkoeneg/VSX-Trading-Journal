import type { MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { runThemeTransition } from "@/lib/theme-transition";
import { useTheme, type Theme } from "@/providers/theme-provider";
import "@/components/layout/theme-toggle.css";

/**
 * Dark / light in one click, next to the bell (Settings has the same choice, but this is quicker).
 * The icon shows the theme you are in: the sun turns away and the moon turns in when it goes dark.
 * The page changes with a circle growing from this button.
 * With `value` + `onChange` it follows that choice instead of the saved theme (the viewer page
 * uses this so a friend's change is never saved and never reaches the login screen).
 */
export function ThemeToggle({
  value,
  onChange,
}: {
  value?: Theme | undefined;
  onChange?: ((theme: Theme) => void) | undefined;
}) {
  const provider = useTheme();
  const theme = value ?? provider.theme;
  const apply = onChange ?? provider.setTheme;
  const next = theme === "dark" ? "light" : "dark";

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    runThemeTransition(() => apply(next), {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      <Sun className="size-4 scale-100 rotate-0 transition-all duration-300 dark:scale-0 dark:-rotate-90" />
      <Moon className="absolute size-4 scale-0 rotate-90 transition-all duration-300 dark:scale-100 dark:rotate-0" />
    </Button>
  );
}
