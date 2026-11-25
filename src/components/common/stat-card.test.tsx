import { render, screen } from "@testing-library/react";
import { StatCard } from "@/components/common/stat-card";

describe("StatCard", () => {
  it("shows a very long number in full (never cut to an ellipsis in the text)", () => {
    render(<StatCard label="Net P&L this month" value="+$1,107,142.00" hint="November 2026" />);
    const value = screen.getByText("+$1,107,142.00");
    expect(value.getAttribute("title")).toBe("+$1,107,142.00");
  });

  it("still works with a number and with elements as the value", () => {
    render(
      <>
        <StatCard label="Trades" value={17} hint="Opened this month" />
        <StatCard label="Custom" value={<span>custom</span>} hint="x" />
      </>,
    );
    expect(screen.getByText("17")).toBeTruthy();
    expect(screen.getByText("custom")).toBeTruthy();
  });
});
