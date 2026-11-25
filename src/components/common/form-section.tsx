import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The box every group of fields in a modal sits in. Shared so no form draws its own. */
export const SECTION_BOX = "surface-inset grid gap-3 p-4";

/**
 * THE way to group fields in a modal (or the parts of a read view): a titled inset block. Every
 * form body is a stack of these, whatever the form: no hand-made `surface-inset` boxes. Titles are
 * never numbered, in any form. `aside` is a small note on the right ("3 picked"); `htmlFor` makes
 * the title the label of the one control inside. Fields that are rarely needed go in an
 * `OptionalSection` instead.
 */
export function FormSection({
  title,
  htmlFor,
  aside,
  className,
  children,
}: {
  title: string;
  htmlFor?: string | undefined;
  aside?: ReactNode;
  /** Layout only (e.g. `flex-1` so a section fills the height left in its column). */
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section className={cn(SECTION_BOX, className)}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
          {htmlFor !== undefined ? <label htmlFor={htmlFor}>{title}</label> : title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}
