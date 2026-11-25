import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { PictureCarousel } from "@/features/playbook/picture-carousel";

vi.mock("@/lib/supabase/playbook-storage", () => ({
  signedPlaybookImageUrl: async (p: string) => `https://signed/${p}`,
}));

const show = (paths: string[]) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PictureCarousel paths={paths} alt="Example" />
    </QueryClientProvider>,
  );

describe("PictureCarousel", () => {
  it("has no arrows for one picture", () => {
    show(["a"]);
    expect(screen.queryByRole("button", { name: "Next picture" })).toBeNull();
  });

  it("flips with the arrows, and wraps around", async () => {
    show(["a", "b", "c"]);
    expect(await screen.findByAltText("Example (1 of 3)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
    expect(await screen.findByAltText("Example (2 of 3)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Previous picture" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous picture" }));
    expect(await screen.findByAltText("Example (3 of 3)")).toBeTruthy();
  });

  it("opens the zoom viewer when the picture is clicked", () => {
    show(["a", "b"]);
    fireEvent.click(screen.getByRole("button", { name: "Open the picture at full size" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
