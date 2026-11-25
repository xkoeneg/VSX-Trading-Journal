import { fireEvent, render, screen, within } from "@testing-library/react";
import { Wallet } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";

function Harness({ onSubmit = vi.fn() }: { onSubmit?: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <ModalShell
      open={open}
      onOpenChange={setOpen}
      icon={Wallet}
      eyebrow="Eyebrow"
      title="Add account"
      description="Track an account."
      badges={<span>Pill</span>}
    >
      <ModalForm
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        footer={<ModalActions onCancel={() => setOpen(false)} submit="Save" />}
      >
        <input name="name" aria-label="Name" />
      </ModalForm>
    </ModalShell>
  );
}

describe("ModalShell", () => {
  it("shows the title, description and pills in one header", () => {
    render(<Harness />);
    const dialog = screen.getByRole("dialog", { name: "Add account" });
    expect(within(dialog).getByText("Track an account.")).toBeTruthy();
    expect(within(dialog).getByText("Eyebrow")).toBeTruthy();
    expect(within(dialog).getByText("Pill")).toBeTruthy();
  });

  it("keeps the form's footer inside the form and submits from it", () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    const save = screen.getByRole("button", { name: "Save" });
    expect(save.closest("form")).not.toBeNull();
    fireEvent.click(save);
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("closes from the header's ✕ and from Cancel", () => {
    const { unmount } = render(<Harness />);
    // The dialog's own ✕ is hidden by CSS; the header's one is the one people use.
    fireEvent.click(screen.getByTitle("Close"));
    expect(screen.queryByRole("dialog")).toBeNull();
    unmount();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("ConfirmDialog", () => {
  function Confirm({ onConfirm }: { onConfirm: () => void }) {
    const [open, setOpen] = useState(true);
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete this trade?"
        description="This can't be undone."
        onConfirm={onConfirm}
      />
    );
  }

  it("asks first, and only the red button confirms", () => {
    const onConfirm = vi.fn();
    render(<Confirm onConfirm={onConfirm} />);
    const dialog = screen.getByRole("alertdialog", {
      name: "Delete this trade?",
    });
    expect(within(dialog).getByText("This can't be undone.")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirms with the Delete button", () => {
    const onConfirm = vi.fn();
    render(<Confirm onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
