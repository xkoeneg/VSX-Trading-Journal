import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { RangeCalendar } from "@/components/common/range-calendar";

function Harness({ from = null, to = null }: { from?: string | null; to?: string | null }) {
  const [range, setRange] = useState<{ from: string | null; to: string | null }>({ from, to });
  return (
    <>
      <RangeCalendar
        from={range.from}
        to={range.to}
        onChange={(f, t) => setRange({ from: f, to: t })}
        onDone={() => undefined}
      />
      <output data-testid="range">{`${range.from ?? "-"} → ${range.to ?? "-"}`}</output>
    </>
  );
}

const day = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const range = () => screen.getByTestId("range").textContent;

afterEach(cleanup);

describe("RangeCalendar", () => {
  it("starts on the month of the range", () => {
    render(<Harness from="2026-10-05" to="2026-10-09" />);
    expect(screen.getByText("October 2026")).toBeTruthy();
  });

  it("picks a first day, then a last day", () => {
    render(<Harness from="2026-10-01" to="2026-10-01" />);
    day("October 12, 2026"); // a finished range → starts over
    expect(range()).toBe("2026-10-12 → -");
    day("October 20, 2026");
    expect(range()).toBe("2026-10-12 → 2026-10-20");
  });

  it("swaps the days when the second click is earlier", () => {
    render(<Harness from="2026-10-15" />);
    day("October 3, 2026");
    expect(range()).toBe("2026-10-03 → 2026-10-15");
  });

  it("allows a single day", () => {
    render(<Harness from="2026-10-15" />);
    day("October 15, 2026");
    expect(range()).toBe("2026-10-15 → 2026-10-15");
  });

  it("marks both ends as pressed and clears", () => {
    render(<Harness from="2026-10-05" to="2026-10-09" />);
    expect(
      screen.getByRole("button", { name: "October 5, 2026" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "October 9, 2026" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "October 7, 2026" }).getAttribute("aria-pressed"),
    ).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(range()).toBe("- → -");
  });
});
