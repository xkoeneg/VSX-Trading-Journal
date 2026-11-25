import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppearanceSection } from "@/features/settings/sections/appearance-section";
import { ThemeProvider } from "@/providers/theme-provider";

// The hand is tested on its own; here it only has to change the theme.
vi.mock("@/lib/theme-hand-transition", () => ({
  runHandThemeTransition: (apply: () => void) => apply(),
}));

beforeEach(() => {
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  localStorage.clear();
  document.documentElement.classList.add("dark");
});
afterEach(cleanup);

const dark = () => screen.getByRole("radio", { name: /Dark/ });
const light = () => screen.getByRole("radio", { name: /Light/ });

describe("AppearanceSection theme choice", () => {
  it("switches to light and back to dark when the two cards are pressed", () => {
    render(
      <ThemeProvider>
        <AppearanceSection />
      </ThemeProvider>,
    );
    const html = document.documentElement;
    expect(dark().getAttribute("aria-checked")).toBe("true");

    fireEvent.click(light());
    expect(html.classList.contains("dark")).toBe(false);
    expect(light().getAttribute("aria-checked")).toBe("true");
    expect(dark().getAttribute("aria-checked")).toBe("false");

    fireEvent.click(dark());
    expect(html.classList.contains("dark")).toBe(true);
    expect(dark().getAttribute("aria-checked")).toBe("true");
  });

  it("does nothing when the theme that is already on is pressed", () => {
    render(
      <ThemeProvider>
        <AppearanceSection />
      </ThemeProvider>,
    );
    fireEvent.click(dark());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
