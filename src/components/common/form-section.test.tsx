import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { FormSection } from "@/components/common/form-section";
import { OptionalSection } from "@/components/common/optional-section";

describe("FormSection", () => {
  it("shows its title and note, and can label its control", () => {
    render(
      <FormSection title="Setups" htmlFor="setups" aside={<span>3 picked</span>}>
        <input id="setups" />
      </FormSection>,
    );
    expect(screen.getByText("3 picked")).toBeTruthy();
    expect(screen.getByLabelText("Setups")).toBeTruthy();
  });
});

function Folded({ keepMounted }: { keepMounted: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <OptionalSection
      title="Extra details"
      open={open}
      onOpenChange={setOpen}
      keepMounted={keepMounted}
      status="On"
    >
      <input aria-label="Extra" />
    </OptionalSection>
  );
}

describe("OptionalSection", () => {
  it("is labelled optional, shows its status while folded, and opens on click", () => {
    render(<Folded keepMounted={false} />);
    expect(screen.queryByLabelText("Extra")).toBeNull();
    expect(screen.getByText("On")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Extra details \(optional\)/ }));
    expect(screen.getByLabelText("Extra")).toBeTruthy();
  });

  it("keeps its fields in the form while folded when asked to", () => {
    render(<Folded keepMounted />);
    expect(screen.getByLabelText("Extra", { selector: "input" })).toBeTruthy();
  });
});
