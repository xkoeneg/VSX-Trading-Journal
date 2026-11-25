import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { SECTION_BOX } from "@/components/common/form-section";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

/**
 * Fields most people leave empty, folded away under one quiet line ("Title (optional)") so the
 * modal stays short. Opened, they sit in the same box as a `FormSection`. The parent owns `open`.
 * Use `keepMounted` when the fields are plain uncontrolled inputs (they must stay in the form
 * while folded); otherwise keep their values in the parent. `status` is a small word on the
 * right while folded ("On").
 */
export function OptionalSection({
  title,
  open,
  onOpenChange,
  status,
  keepMounted = false,
  contentClassName,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status?: string | undefined;
  keepMounted?: boolean | undefined;
  /** Extra classes for the box, e.g. the columns of its grid. */
  contentClassName?: string | undefined;
  children: ReactNode;
}) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground [&[data-state=open]>svg]:rotate-90"
        >
          <ChevronRight className="size-3.5 transition-transform" />
          <span>{title} (optional)</span>
          {status !== undefined && !open && <span className="ml-auto text-primary">{status}</span>}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent
        {...(keepMounted ? { forceMount: true as const } : {})}
        className={cn(keepMounted && "data-[state=closed]:hidden")}
      >
        <div className={cn(SECTION_BOX, "mt-2", contentClassName)}>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
