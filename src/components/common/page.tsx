import type { ReactNode } from "react";

/**
 * Standard page wrapper. EVERY page renders inside <Page> so headers and
 * vertical spacing (space-y-6) stay identical across the app.
 */
export function Page({
  title,
  subtitle,
  eyebrow,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Small line above the title (e.g. a greeting). */
  eyebrow?: string;
  /** Right-aligned header content (buttons, filters). */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="text-sm text-muted-foreground">{eyebrow}</p>}
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
      </header>
      {children}
    </div>
  );
}
