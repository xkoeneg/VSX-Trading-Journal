import { Megaphone } from "lucide-react";
import { ModalShell } from "@/components/common/modal-shell";
import { NoticeForm } from "@/features/notices/notice-form";
import { emptyNotice, noticeToInput } from "@/lib/notices";
import type { MarketNotice, NoticeInput, NoticeType } from "@/types/notices";

/**
 * Add or edit a notice: one dialog for both (`notice` = edit, null = add a new one of `newType`).
 * Controlled: the page owns `open`. The form is its own component, so it starts fresh on every open.
 */
export function NoticeDialog({
  open,
  onOpenChange,
  notice,
  newType,
  knownSessions,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notice: MarketNotice | null;
  newType: NoticeType;
  knownSessions: string[];
  onSave: (notice: NoticeInput) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={Megaphone}
      title={notice ? "Edit notice" : "Add notice"}
      description="Add pictures of the chart, name what it taught you and break it into parts."
    >
      {open && (
        <NoticeForm
          key={notice?.id ?? "new"}
          initial={notice ? noticeToInput(notice) : emptyNotice(newType)}
          editing={notice !== null}
          knownSessions={knownSessions}
          onSave={(n) => {
            onSave(n);
            onOpenChange(false);
          }}
          onClose={() => onOpenChange(false)}
        />
      )}
    </ModalShell>
  );
}
