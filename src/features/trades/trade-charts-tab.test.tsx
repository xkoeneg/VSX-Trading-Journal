import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TradeChartsTab } from "@/features/trades/trade-charts-tab";
import { useScreenshotDraft } from "@/features/trades/use-screenshot-draft";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { TradeScreenshot } from "@/types/trading";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), message: vi.fn() } }));
vi.mock("@/features/trades/trade-screenshot", () => ({
  TradeScreenshot: ({ path }: { path: string }) => <span data-testid="saved">{path}</span>,
}));
vi.mock("@/lib/supabase/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage")>()),
  downloadScreenshot: vi.fn(() =>
    Promise.resolve(new File(["x"], "downloaded.png", { type: "image/png" })),
  ),
}));

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});
afterEach(cleanup);

const png = (name = "a.png") => new File(["x"], name, { type: "image/png" });
const saved = (
  id: string,
  timeframe: TradeScreenshot["timeframe"],
  position = 0,
): TradeScreenshot => ({
  id,
  tradeId: "t1",
  timeframe,
  path: `u/${id}.png`,
  position,
});
const keys = (items: { key: string }[]) => items.map((s) => s.key);

describe("useScreenshotDraft", () => {
  it("adds pictures to a timeframe and ignores files that are not images", () => {
    const { result } = renderHook(() => useScreenshotDraft([]));
    act(() => result.current.add("4h", [png(), new File(["x"], "a.txt", { type: "text/plain" })]));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]?.timeframe).toBe("4h");
    expect(result.current.plan.uploads).toHaveLength(1);
    expect(result.current.count).toBe(1);
  });

  it("takes a saved picture off without losing the others", () => {
    const { result } = renderHook(() =>
      useScreenshotDraft([saved("s1", "daily"), saved("s2", "daily", 1)]),
    );
    act(() => result.current.remove("s1"));
    expect(result.current.plan.removed).toEqual(["s1"]);
    expect(keys(result.current.items)).toEqual(["s2"]);
    // The one left moves up to the first place.
    expect(result.current.plan.moves).toEqual([{ id: "s2", position: 0 }]);
  });

  it("reorders inside a timeframe and plans the new places", () => {
    const { result } = renderHook(() =>
      useScreenshotDraft([saved("a", "daily"), saved("b", "daily", 1), saved("c", "daily", 2)]),
    );
    act(() => result.current.reorder("c", "a"));
    expect(keys(result.current.items)).toEqual(["c", "a", "b"]);
    expect(result.current.plan.moves).toEqual([
      { id: "c", position: 0 },
      { id: "a", position: 1 },
      { id: "b", position: 2 },
    ]);
  });

  it("copies a saved picture to another timeframe, leaving the original where it is", async () => {
    const { result } = renderHook(() => useScreenshotDraft([saved("a", "daily")]));
    await act(() => result.current.copy("a", "4h", null));
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(result.current.items.map((s) => s.timeframe)).toEqual(["daily", "4h"]);
    expect(result.current.plan.removed).toEqual([]);
    expect(result.current.plan.uploads.map((u) => u.shot.timeframe)).toEqual(["4h"]);
  });

  it("copies a new picture too, and puts it before a chosen one", async () => {
    const { result } = renderHook(() => useScreenshotDraft([saved("x", "1h")]));
    act(() => result.current.add("daily", [png()]));
    const fresh = result.current.items[1]?.key ?? "";
    await act(() => result.current.copy(fresh, "1h", "x"));
    const inOneHour = result.current.items.filter((s) => s.timeframe === "1h");
    expect(inOneHour).toHaveLength(2);
    expect(inOneHour[0]?.file).not.toBeNull(); // the copy sits before the saved one
    expect(inOneHour[1]?.key).toBe("x");
  });

  it("starts with the saved notes and edits one", () => {
    const { result } = renderHook(() =>
      useScreenshotDraft([], { ...NO_CHART_NOTES, daily: "Bias up" }),
    );
    expect(result.current.notes.daily).toBe("Bias up");
    act(() => result.current.setNote("1h", "Retest"));
    expect(result.current.notes["1h"]).toBe("Retest");
  });

  it("pastes into the active timeframe", () => {
    const { result } = renderHook(() => useScreenshotDraft([]));
    expect(result.current.active).toBe("result");
    act(() => result.current.setActive("1h"));
    expect(result.current.active).toBe("1h");
  });
});

function Tab({ existing = [] as TradeScreenshot[], notes = NO_CHART_NOTES }) {
  const draft = useScreenshotDraft(existing, notes);
  return (
    <>
      <TradeChartsTab draft={draft} />
      <output data-testid="count">{draft.count}</output>
    </>
  );
}

describe("TradeChartsTab", () => {
  it("shows all 8 timeframes and the saved pictures", () => {
    render(<Tab existing={[saved("s1", "daily")]} />);
    for (const label of ["Execution/Result", "Daily", "4H", "1H", "30M", "15M", "5M", "1M"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByTestId("saved").textContent).toBe("u/s1.png");
  });

  it("drops pictures onto a timeframe", () => {
    render(<Tab />);
    const card = screen.getByText("15M").closest("div[class*='surface-inset']") as HTMLElement;
    fireEvent.drop(card, { dataTransfer: { files: [png()] } });
    expect(screen.getByTestId("count").textContent).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Remove 15M screenshot" }));
    expect(screen.getByTestId("count").textContent).toBe("0");
  });

  it("numbers the pictures of a timeframe in order, and renumbers after a removal", () => {
    render(<Tab existing={[saved("a", "daily"), saved("b", "daily", 1), saved("c", "4h")]} />);
    expect(screen.getAllByLabelText(/^Picture \d$/).map((n) => n.textContent)).toEqual([
      "1",
      "2",
      "1",
    ]);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Remove Daily screenshot" })[0] as HTMLElement,
    );
    expect(screen.getAllByLabelText(/^Picture \d$/).map((n) => n.textContent)).toEqual(["1", "1"]);
  });

  it("opens a new picture full size when it is clicked", () => {
    render(<Tab />);
    const card = screen.getByText("5M").closest("div[class*='surface-inset']") as HTMLElement;
    fireEvent.drop(card, { dataTransfer: { files: [png()] } });
    fireEvent.click(screen.getByTitle("View full size"));
    expect(screen.getAllByAltText("5M chart").length).toBeGreaterThan(1);
  });

  it("pastes the copied picture when the Paste button is clicked", async () => {
    const image = new Blob(["x"], { type: "image/png" });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        read: () =>
          Promise.resolve([{ types: ["image/png"], getType: () => Promise.resolve(image) }]),
      },
    });
    render(<Tab />);
    fireEvent.click(screen.getByRole("button", { name: "Paste 4H screenshot" }));
    await waitFor(() => expect(screen.getByTestId("count").textContent).toBe("1"));
    expect(screen.getByRole("button", { name: "Remove 4H screenshot" })).toBeTruthy();
  });

  it("tells you when there is no picture on the clipboard", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        read: () =>
          Promise.resolve([
            { types: ["text/plain"], getType: () => Promise.resolve(new Blob(["hello"])) },
          ]),
      },
    });
    render(<Tab />);
    fireEvent.click(screen.getByRole("button", { name: "Paste 1H screenshot" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByTestId("count").textContent).toBe("0");
  });

  it("keeps notes tucked away until the note button is clicked", () => {
    render(<Tab />);
    expect(screen.queryByLabelText("4H notes")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add 4H note" }));
    expect(screen.getByLabelText("4H notes")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Hide 4H note" }));
    expect(screen.queryByLabelText("4H notes")).toBeNull();
  });

  it("keeps a note for each timeframe and posts it with the form, open or not", () => {
    render(
      <form data-testid="form">
        <Tab />
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add 4H note" }));
    fireEvent.change(screen.getByLabelText("4H notes"), { target: { value: "Sweep of the high" } });
    fireEvent.click(screen.getByRole("button", { name: "Hide 4H note" }));
    const posted = new FormData(screen.getByTestId("form") as HTMLFormElement);
    expect(posted.get("chartNote-4h")).toBe("Sweep of the high");
    expect(posted.get("chartNote-1h")).toBe("");
  });

  it("opens a timeframe's note by itself when it already has one", () => {
    render(<Tab notes={{ ...NO_CHART_NOTES, daily: "Bias up" }} />);
    expect((screen.getByLabelText("Daily notes") as HTMLTextAreaElement).value).toBe("Bias up");
    expect(screen.queryByLabelText("1H notes")).toBeNull();
  });
});
