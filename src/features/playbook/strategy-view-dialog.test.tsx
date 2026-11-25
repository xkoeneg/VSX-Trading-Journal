import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { StrategyViewDialog } from "@/features/playbook/strategy-view-dialog";
import { strategy } from "@/test/playbook-test-utils";

vi.mock("@/lib/supabase/playbook-storage", () => ({
  signedPlaybookImageUrl: async (p: string) => `https://signed/${p}`,
}));

const open = (over: Parameters<typeof strategy>[1]) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StrategyViewDialog
        strategy={strategy("s1", over)}
        open
        onOpenChange={() => {}}
        onEdit={() => {}}
        onRemove={() => {}}
      />
    </QueryClientProvider>,
  );

describe("StrategyViewDialog examples", () => {
  it("shows the examples note under the pictures, apart from the summary", () => {
    open({
      summary: "Only at the open.",
      images: ["a"],
      exampleNotes: "Look for the sweep, then the shift.",
    });
    const note = screen.getByText("Look for the sweep, then the shift.");
    const picture = screen.getByRole("button", { name: "Open the picture at full size" });
    // The note comes after the picture in the page, and the summary is the header's own line.
    expect(picture.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Only at the open.")).toBeTruthy();
  });

  it("shows no note when there is none", () => {
    open({ images: ["a"], exampleNotes: null });
    expect(screen.queryByText(/sweep/)).toBeNull();
  });
});
