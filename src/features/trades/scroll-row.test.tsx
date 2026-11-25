import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ScrollRow } from "@/features/trades/scroll-row";

afterEach(cleanup);

describe("ScrollRow", () => {
  it("shows its items and no arrows when everything fits", () => {
    render(
      <ScrollRow>
        <div>one</div>
        <div>two</div>
      </ScrollRow>,
    );
    expect(screen.getByText("two")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Scroll right" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Scroll left" })).toBeNull();
  });
});
