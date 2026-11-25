import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { PictureView } from "@/features/playbook/picture-view";

vi.mock("@/lib/supabase/playbook-storage", () => ({
  signedPlaybookImageUrl: async (p: string) => `https://signed/${p}`,
}));

const show = (paths: string[]) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PictureView paths={paths} alt="Step 1" />
    </QueryClientProvider>,
  );

describe("PictureView", () => {
  it("shows one picture at a time, and has no switch for a single picture", () => {
    show(["a"]);
    expect(screen.queryByRole("button", { name: /See all/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Open the picture at full size" })).toBeTruthy();
  });

  it("switches to all pictures, numbered, and back", () => {
    show(["a", "b", "c"]);
    fireEvent.click(screen.getByRole("button", { name: "See all 3" }));
    expect(screen.getByText("#1")).toBeTruthy();
    expect(screen.getByText("#3")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /at full size/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "One at a time" }));
    expect(screen.queryByText("#2")).toBeNull();
    expect(screen.getByRole("button", { name: "Next picture" })).toBeTruthy();
  });

  it("opens the zoom viewer from the grid", () => {
    show(["a", "b"]);
    fireEvent.click(screen.getByRole("button", { name: "See all 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Open Step 1 picture 2 at full size" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
