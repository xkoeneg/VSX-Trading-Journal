import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DateTimePicker } from "@/components/common/date-time-picker";

function Harness({ initial, withTime = true }: { initial: string; withTime?: boolean }) {
  const [value, setValue] = useState(initial);
  return (
    <form data-testid="form">
      <DateTimePicker name="when" value={value} onChange={setValue} withTime={withTime} />
      <output data-testid="value">{value}</output>
    </form>
  );
}

const value = () => screen.getByTestId("value").textContent;
/** The picker's own text box: it comes first (the hour and minute boxes only exist while it is open). */
const box = () => screen.getAllByRole("textbox")[0] as HTMLInputElement;
const open = () => fireEvent.click(box());

afterEach(cleanup);

describe("DateTimePicker", () => {
  it("shows the value as text (a text box, not a button) and keeps it in a hidden field", () => {
    render(<Harness initial="2026-10-30T13:26" />);
    const field = box();
    expect(field.type).toBe("text");
    expect(field.value).toBe("Oct 30, 2026 · 1:26 PM");
    const form = screen.getByTestId("form") as HTMLFormElement;
    expect(new FormData(form).get("when")).toBe("2026-10-30T13:26");
  });

  it("picks a day and keeps the time", () => {
    render(<Harness initial="2026-10-30T13:26" />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "October 15, 2026" }));
    expect(value()).toBe("2026-10-15T13:26");
  });

  it("moves between months", () => {
    render(<Harness initial="2026-10-30T13:26" />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("November 2026")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "November 3, 2026" }));
    expect(value()).toBe("2026-11-03T13:26");
  });

  it("changes the hour, the minutes and AM / PM", () => {
    render(<Harness initial="2026-10-30T13:26" />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Hour +1" }));
    expect(value()).toBe("2026-10-30T14:26");
    fireEvent.click(screen.getByRole("button", { name: "Minute +5" }));
    expect(value()).toBe("2026-10-30T14:31");
    fireEvent.click(screen.getByRole("button", { name: "AM" }));
    expect(value()).toBe("2026-10-30T02:31");
  });

  it("types a time", () => {
    render(<Harness initial="2026-10-30T13:26" />);
    open();
    const minutes = screen.getByLabelText("Minute");
    fireEvent.change(minutes, { target: { value: "07" } });
    fireEvent.blur(minutes);
    expect(value()).toBe("2026-10-30T13:07");
  });

  it("works with a date only", () => {
    render(<Harness initial="2026-10-30" withTime={false} />);
    expect(box().value).toBe("Oct 30, 2026");
    open();
    expect(screen.queryByLabelText("Hour")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "October 9, 2026" }));
    expect(value()).toBe("2026-10-09");
  });
});
