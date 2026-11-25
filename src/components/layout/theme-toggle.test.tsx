import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ThemeProvider } from "@/providers/theme-provider";

beforeEach(() => {
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
  localStorage.clear();
});

describe("ThemeToggle", () => {
  it("switches between dark and light and says what the next click does", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    const html = document.documentElement;
    const button = screen.getByRole("button");
    const startedDark = button.getAttribute("aria-label") === "Switch to light theme";

    fireEvent.click(button);
    expect(html.classList.contains("dark")).toBe(!startedDark);
    expect(screen.getByRole("button")).toHaveAttribute(
      "aria-label",
      startedDark ? "Switch to dark theme" : "Switch to light theme",
    );

    fireEvent.click(screen.getByRole("button"));
    expect(html.classList.contains("dark")).toBe(startedDark);
  });
});
