import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteJournalOption,
  insertJournalOption,
  updateJournalOptions,
} from "@/lib/supabase/queries";
import { TradesProvider } from "@/providers/trades-provider";
import { useJournalOptions } from "@/providers/use-journal-options";
import { queryWrapper, seededQueryClient } from "@/test/provider-test-utils";
import type { JournalOption, Trade } from "@/types/trading";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock("@/lib/supabase/queries", async () => (await import("@/test/fake-db")).queriesMock);
vi.mock("@/lib/supabase/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage")>()),
  removeScreenshotsQuietly: vi.fn(() => Promise.resolve()),
}));

const option = (
  id: string,
  name: string,
  kind: JournalOption["kind"] = "setup",
  extra: Partial<JournalOption> = {},
): JournalOption => ({ id, kind, name, color: "none", position: 0, ...extra });

function setup(kind: JournalOption["kind"], seed: { options?: JournalOption[]; trades?: Trade[] }) {
  const client = seededQueryClient({
    ...(seed.options ? { journalOptions: seed.options } : {}),
    ...(seed.trades ? { trades: seed.trades } : {}),
  });
  return renderHook(() => useJournalOptions(kind), {
    wrapper: queryWrapper(client, ({ children }) => <TradesProvider>{children}</TradesProvider>),
  });
}

const names = (r: { current: { options: { value: string }[] } }) =>
  r.current.options.map((o) => o.value);

describe("useJournalOptions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists the saved choices of its kind in their saved order", () => {
    const { result } = setup("setup", {
      options: [
        option("1", "Reversal", "setup", { position: 1 }),
        option("2", "FVG", "confluence"),
        option("3", "ORB", "setup", { position: 0, color: "green" }),
      ],
    });
    expect(result.current.options).toEqual([
      { value: "ORB", color: "green" },
      { value: "Reversal", color: "none" },
    ]);
  });

  it("saves a new choice last, at once and in the database", async () => {
    const { result } = setup("mistake", {
      options: [option("1", "Revenge", "mistake", { position: 4 })],
    });
    act(() => result.current.add("  FOMO "));
    await waitFor(() => expect(names(result)).toEqual(["Revenge", "FOMO"]));
    await waitFor(() =>
      expect(insertJournalOption).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "mistake", name: "FOMO", position: 5, color: "none" }),
      ),
    );
  });

  it("ignores blanks and choices that already exist", () => {
    const { result } = setup("setup", { options: [option("1", "ORB")] });
    act(() => {
      result.current.add("  ");
      result.current.add("ORB");
    });
    expect(insertJournalOption).not.toHaveBeenCalled();
  });

  it("changes a colour and saves only that choice", async () => {
    const { result } = setup("setup", { options: [option("1", "ORB"), option("2", "FVG")] });
    act(() => result.current.recolor("ORB", "red"));
    await waitFor(() =>
      expect(result.current.options.find((o) => o.value === "ORB")?.color).toBe("red"),
    );
    await waitFor(() =>
      expect(updateJournalOptions).toHaveBeenCalledWith([
        expect.objectContaining({ id: "1", color: "red" }),
      ]),
    );
  });

  it("reorders, saving the choices whose place changed", async () => {
    const { result } = setup("setup", {
      options: [
        option("1", "A", "setup", { position: 0 }),
        option("2", "B", "setup", { position: 1 }),
        option("3", "C", "setup", { position: 2 }),
      ],
    });
    act(() => result.current.reorder(["C", "A", "B"]));
    await waitFor(() => expect(names(result)).toEqual(["C", "A", "B"]));
    await waitFor(() => expect(updateJournalOptions).toHaveBeenCalledTimes(1));
    const saved = vi.mocked(updateJournalOptions).mock.calls[0]?.[0] ?? [];
    expect(saved.map((o) => [o.name, o.position])).toEqual([
      ["C", 0],
      ["A", 1],
      ["B", 2],
    ]);
  });

  it("deletes a choice from the list and the database, without touching trades", async () => {
    const trade = { id: "t", setups: ["ORB"], confluences: [], mistakes: [] } as unknown as Trade;
    const { result } = setup("setup", { options: [option("1", "ORB")], trades: [trade] });
    act(() => result.current.remove("ORB"));
    await waitFor(() => expect(names(result)).toEqual([]));
    await waitFor(() => expect(deleteJournalOption).toHaveBeenCalledWith("1"));
  });
});
