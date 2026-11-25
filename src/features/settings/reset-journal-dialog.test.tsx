import { fireEvent, render, screen } from "@testing-library/react";
import { ResetJournalDialog, RESET_PHRASE } from "@/features/settings/reset-journal-dialog";

function setup(props: { busy?: boolean } = {}) {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <ResetJournalDialog
      open
      onOpenChange={onOpenChange}
      accountCount={2}
      tradeCount={1}
      busy={props.busy ?? false}
      progress={null}
      onConfirm={onConfirm}
    />,
  );
  return { onConfirm, onOpenChange };
}

const erase = () => screen.getByRole("button", { name: /erase everything/i });
const box = () => screen.getByRole("textbox");

describe("ResetJournalDialog", () => {
  it("says what will be erased, with the counts", () => {
    setup();
    expect(screen.getByText("Accounts").parentElement).toHaveTextContent("2");
    expect(screen.getByText("Trades").parentElement).toHaveTextContent("1");
  });

  it("keeps the red button off until the phrase is typed", () => {
    const { onConfirm } = setup();
    expect(erase()).toBeDisabled();
    fireEvent.change(box(), { target: { value: "DELETE" } });
    expect(erase()).toBeDisabled();
    fireEvent.change(box(), { target: { value: RESET_PHRASE } });
    expect(erase()).toBeEnabled();
    fireEvent.click(erase());
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("accepts the phrase in small letters and with spaces around it", () => {
    setup();
    fireEvent.change(box(), { target: { value: `  ${RESET_PHRASE.toLowerCase()} ` } });
    expect(erase()).toBeEnabled();
  });

  it("does not confirm on Enter while the phrase is wrong", () => {
    const { onConfirm } = setup();
    fireEvent.change(box(), { target: { value: "nope" } });
    fireEvent.submit(box().closest("form") as HTMLFormElement);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("locks everything while it works and can't be closed", () => {
    const { onOpenChange } = setup({ busy: true });
    expect(box()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.keyDown(box(), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
