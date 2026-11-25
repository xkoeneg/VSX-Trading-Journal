import { fireEvent, render, screen } from "@testing-library/react";
import { Banknote } from "lucide-react";
import { DeleteAction, EditAction, RowAction, RowActions } from "@/components/common/row-actions";

describe("RowActions", () => {
  it("renders edit, delete and a custom action that only ask the parent", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onPay = vi.fn();
    render(
      <div className="group/actions">
        <RowActions>
          <RowAction icon={Banknote} tone="profit" label="Record payout" onClick={onPay} />
          <EditAction label="Edit Main" onClick={onEdit} />
          <DeleteAction label="Delete Main" onClick={onDelete} />
        </RowActions>
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit Main" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Main" }));
    fireEvent.click(screen.getByRole("button", { name: "Record payout" }));
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
    expect(onPay).toHaveBeenCalledOnce();
  });

  it("uses the label as the tooltip unless a title is given, and is slid in by the row's hover", () => {
    render(
      <RowActions>
        <EditAction label="Edit rule X" onClick={() => {}} />
        <DeleteAction label="Delete rule X" title="Delete" onClick={() => {}} />
      </RowActions>,
    );
    const edit = screen.getByRole("button", { name: "Edit rule X" });
    expect(edit.getAttribute("title")).toBe("Edit rule X");
    expect(screen.getByRole("button", { name: "Delete rule X" }).getAttribute("title")).toBe(
      "Delete",
    );
    // The reveal depends on the row having `group/actions`: the classes must name that group.
    expect(edit.className).toContain("group-hover/actions");
  });
});
