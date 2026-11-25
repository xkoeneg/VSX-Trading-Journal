import { render, screen } from "@testing-library/react";
import { MarqueeText } from "@/components/common/marquee-text";

describe("MarqueeText", () => {
  it("shows its text and does not break where animation or ResizeObserver are missing", () => {
    render(<MarqueeText>London + New York</MarqueeText>);
    expect(screen.getByText("London + New York")).toBeInTheDocument();
  });
});
