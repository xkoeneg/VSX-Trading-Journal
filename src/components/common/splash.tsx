import type { ReactNode } from "react";
import { BrandMark } from "@/components/common/brand-mark";

/** Full-screen centered message (loading, setup problem, load error). `children` = optional actions. */
export function Splash({
  title,
  description,
  children,
}: {
  title?: string | undefined;
  description?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <div className="app-backdrop grid min-h-dvh place-items-center p-4">
      <div className="grid max-w-sm justify-items-center gap-3 text-center">
        <BrandMark size="lg" />
        {title && <h1 className="text-lg font-semibold tracking-tight">{title}</h1>}
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
        {children}
      </div>
    </div>
  );
}
