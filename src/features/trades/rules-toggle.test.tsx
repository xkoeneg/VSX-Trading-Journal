import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { RulesToggle } from "@/features/trades/rules-toggle";
import type { RulesStatus } from "@/types/trading";

afterEach(cleanup);

function Harness({ start = null }: { start?: RulesStatus | null }) {
  const [value, setValue] = useState<RulesStatus | null>(start);
  return (
    <form data-testid="form">
      <RulesToggle value={value} onChange={setValue} />
    </form>
  );
}

const posted = () => new FormData(screen.getByTestId("form") as HTMLFormElement).get("rules");

describe("RulesToggle", () => {
  it("starts unreviewed and posts an empty value", () => {
    render(<Harness />);
    expect(posted()).toBe("");
  });

  it("chooses Followed or Broken, and clears by clicking the chosen one again", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: /Followed/ }));
    expect(posted()).toBe("followed");
    fireEvent.click(screen.getByRole("button", { name: /Broken/ }));
    expect(posted()).toBe("broken");
    fireEvent.click(screen.getByRole("button", { name: /Broken/ }));
    expect(posted()).toBe("");
  });
});
