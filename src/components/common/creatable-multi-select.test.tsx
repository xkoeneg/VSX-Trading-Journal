import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CreatableMultiSelect } from "@/components/common/creatable-multi-select";
import type { JournalColor } from "@/types/trading";

// The list inside the popover (cmdk) needs a few browser features jsdom doesn't have.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

function Harness({
  start = [],
  onCreate,
  onDelete,
  onRecolor,
}: {
  start?: string[];
  onCreate?: (value: string) => void;
  onDelete?: (value: string) => void;
  onRecolor?: (value: string, color: JournalColor) => void;
}) {
  const [values, setValues] = useState(start);
  return (
    <form data-testid="form">
      <CreatableMultiSelect
        name="setup"
        values={values}
        onChange={setValues}
        options={[
          { value: "FVG", color: "none" },
          { value: "ORB", color: "green" },
        ]}
        onCreate={onCreate}
        onDelete={onDelete}
        onRecolor={onRecolor}
        placeholder="Select setups…"
      />
    </form>
  );
}

const posted = () =>
  new FormData(screen.getByTestId("form") as HTMLFormElement).getAll("setup") as string[];
const open = () => fireEvent.click(screen.getByRole("combobox"));

describe("CreatableMultiSelect", () => {
  it("shows the chosen values as chips and posts them with the form", () => {
    render(<Harness start={["ORB"]} />);
    expect(screen.getByRole("button", { name: "Remove ORB" })).toBeTruthy();
    expect(posted()).toEqual(["ORB"]);
  });

  it("picks an option from the list, and removes it with its chip", () => {
    render(<Harness />);
    open();
    fireEvent.click(screen.getByText("FVG"));
    expect(posted()).toEqual(["FVG"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove FVG" }));
    expect(posted()).toEqual([]);
  });

  it("creates a value that is not in the list", () => {
    const onCreate = vi.fn();
    render(<Harness onCreate={onCreate} />);
    open();
    fireEvent.change(screen.getByPlaceholderText(/search or type/i), {
      target: { value: "Sweep" },
    });
    fireEvent.click(screen.getByText(/Create/));
    expect(onCreate).toHaveBeenCalledWith("Sweep");
    expect(posted()).toEqual(["Sweep"]);
  });

  it("treats a value that only differs by case as the existing one", () => {
    const onCreate = vi.fn();
    render(<Harness onCreate={onCreate} />);
    open();
    fireEvent.change(screen.getByPlaceholderText(/search or type/i), { target: { value: "orb" } });
    expect(screen.queryByText(/Create/)).toBeNull();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("asks before deleting a choice, then removes it and unpicks it", () => {
    const onDelete = vi.fn();
    render(<Harness start={["ORB"]} onDelete={onDelete} />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Delete ORB" }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(posted()).toEqual(["ORB"]);

    fireEvent.click(screen.getByRole("button", { name: "Delete ORB" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledWith("ORB");
    expect(posted()).toEqual([]);
  });

  it("changes the colour from the dot next to a choice", () => {
    const onRecolor = vi.fn();
    render(<Harness onRecolor={onRecolor} />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Colour of FVG" }));
    fireEvent.click(screen.getByRole("radio", { name: "Blue" }));
    expect(onRecolor).toHaveBeenCalledWith("FVG", "blue");
  });

  it("shows no delete or colour buttons when the list can't be edited", () => {
    render(<Harness />);
    open();
    expect(screen.queryByRole("button", { name: "Delete FVG" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Colour of FVG" })).toBeNull();
  });
});
