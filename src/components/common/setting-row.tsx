import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

/** A settings line: label + description on the left, a control (usually <Switch>) on the right. */
export function SettingRow({
  id,
  label,
  description,
  children,
}: {
  /** Must equal the control's id so the label is clickable. */
  id: string;
  label: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="surface-inset flex items-center justify-between p-3">
      <div className="grid gap-0.5">
        <Label htmlFor={id} className="text-sm font-medium">
          {label}
        </Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
