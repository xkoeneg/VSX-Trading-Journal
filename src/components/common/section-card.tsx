import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The standard glass card. With a `title` it renders the standard card header
 * (title left; small meta + optional action right). Content sits in a flex column that fills the
 * card, so side-by-side cards can stretch to equal height (give a child `flex-1` to fill the rest).
 */
export function SectionCard({
  title,
  meta,
  action,
  className,
  children,
}: {
  title?: string;
  meta?: string;
  /** Header button, e.g. "+ Add account". Use <Button size="sm" variant="outline" className="bg-card">. */
  action?: ReactNode;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section className={cn("glass flex flex-col p-5", className)}>
      {title ? (
        <>
          <div className="flex min-h-8 items-center justify-between gap-3">
            <h2 className="font-semibold tracking-tight">{title}</h2>
            <div className="flex items-center gap-3">
              {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
              {action}
            </div>
          </div>
          <div className="mt-4 flex min-h-0 flex-1 flex-col">{children}</div>
        </>
      ) : (
        children
      )}
    </section>
  );
}
