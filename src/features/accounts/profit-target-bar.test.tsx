import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfitTargetBar } from "@/features/accounts/profit-target-bar";

describe("ProfitTargetBar", () => {
  it("shows the percent and the target balance", () => {
    const { container } = render(<ProfitTargetBar progress={25} profitTarget={110000} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Profit target");
    expect(text).toContain("25.0%");
    expect(text).toContain("Target $110,000.00");
    expect(text).not.toContain("Reached");
  });

  it("says when the target is reached", () => {
    const { container } = render(<ProfitTargetBar progress={100} profitTarget={110000} />);
    expect(container.textContent ?? "").toContain("Reached");
  });
});
