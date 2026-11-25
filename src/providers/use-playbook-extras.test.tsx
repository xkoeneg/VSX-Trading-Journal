import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deletePlaybookStrategy,
  insertPlaybookStrategy,
  savePlaybookSettings,
  upsertPlaybookStrategies,
} from "@/lib/supabase/playbook-queries";
import { removePlaybookImagesQuietly } from "@/lib/supabase/playbook-storage";
import { dateToDay } from "@/lib/trades";
import { useCreed } from "@/providers/use-creed";
import { usePlaybookStrategies } from "@/providers/use-playbook-strategies";
import { useProtocol } from "@/providers/use-protocol";
import { playbookWrapper, seededPlaybookClient, strategy } from "@/test/playbook-test-utils";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock(
  "@/lib/supabase/playbook-queries",
  async () => (await import("@/test/fake-playbook-db")).playbookQueriesMock,
);
vi.mock("@/lib/supabase/playbook-storage", () => ({
  MAX_IMAGE_BYTES: 10 * 1024 * 1024,
  removePlaybookImagesQuietly: vi.fn(() => Promise.resolve()),
  uploadPlaybookImage: vi.fn(),
  signedPlaybookImageUrl: vi.fn(),
}));

const step = (id: string, images: string[]) => ({ id, title: id, notes: "", images });

function strategies(seed: Parameters<typeof seededPlaybookClient>[0]) {
  return renderHook(() => usePlaybookStrategies(), {
    wrapper: playbookWrapper(seededPlaybookClient(seed)),
  });
}

beforeEach(() => vi.clearAllMocks());

describe("usePlaybookStrategies", () => {
  it("adds a strategy last", async () => {
    const { result } = strategies({ strategies: [strategy("a", { position: 0 })] });
    act(() =>
      result.current.add({
        id: "b",
        title: "Breakout",
        summary: null,
        images: [],
        exampleNotes: null,
        steps: [],
      }),
    );
    await waitFor(() => expect(result.current.strategies.map((s) => s.id)).toEqual(["a", "b"]));
    await waitFor(() =>
      expect(insertPlaybookStrategy).toHaveBeenCalledWith(
        expect.objectContaining({ id: "b", position: 1 }),
      ),
    );
  });

  it("keeps the place of an edited strategy and deletes the pictures it no longer uses", async () => {
    const { result } = strategies({
      strategies: [
        strategy("a", { position: 0 }),
        strategy("b", {
          position: 1,
          images: ["u/b/1.png", "u/b/2.png"],
          steps: [step("s", ["u/b/3.png"])],
        }),
      ],
    });
    act(() =>
      result.current.update({
        id: "b",
        title: "Renamed",
        summary: null,
        images: ["u/b/1.png"],
        exampleNotes: null,
        steps: [step("s", [])],
      }),
    );
    await waitFor(() => expect(result.current.strategies[1]?.title).toBe("Renamed"));
    await waitFor(() => expect(upsertPlaybookStrategies).toHaveBeenCalled());
    await waitFor(() =>
      expect(removePlaybookImagesQuietly).toHaveBeenCalledWith(["u/b/2.png", "u/b/3.png"]),
    );
  });

  it("deletes a strategy together with its pictures", async () => {
    const { result } = strategies({
      strategies: [strategy("a", { images: ["u/a/1.png"], steps: [step("s", ["u/a/2.png"])] })],
    });
    act(() => result.current.remove("a"));
    await waitFor(() => expect(result.current.strategies).toEqual([]));
    await waitFor(() => expect(deletePlaybookStrategy).toHaveBeenCalledWith("a"));
    await waitFor(() =>
      expect(removePlaybookImagesQuietly).toHaveBeenCalledWith(["u/a/1.png", "u/a/2.png"]),
    );
  });

  it("saves a new order and only the strategies that moved", async () => {
    const { result } = strategies({
      strategies: [
        strategy("a", { position: 0 }),
        strategy("b", { position: 1 }),
        strategy("c", { position: 2 }),
      ],
    });
    act(() => result.current.reorder(["a", "c", "b"]));
    await waitFor(() =>
      expect(result.current.strategies.map((s) => s.id)).toEqual(["a", "c", "b"]),
    );
    await waitFor(() =>
      expect(upsertPlaybookStrategies).toHaveBeenCalledWith([
        expect.objectContaining({ id: "c", position: 1 }),
        expect.objectContaining({ id: "b", position: 2 }),
      ]),
    );
  });
});

describe("useProtocol", () => {
  const today = dateToDay(new Date());

  function protocol(seed: Parameters<typeof seededPlaybookClient>[0] = {}) {
    return renderHook(() => useProtocol(), {
      wrapper: playbookWrapper(seededPlaybookClient(seed)),
    });
  }

  it("starts with the basics, ticks items for today and resets them", async () => {
    const { result } = protocol();
    act(() => result.current.addStarterItems());
    await waitFor(() => expect(result.current.items).toHaveLength(5));
    const first = result.current.items[0]!.id;

    act(() => result.current.toggle(first));
    await waitFor(() => expect(result.current.done).toEqual([first]));
    await waitFor(() =>
      expect(savePlaybookSettings).toHaveBeenLastCalledWith({
        protocolDay: today,
        protocolDone: [first],
      }),
    );

    act(() => result.current.toggle(first));
    await waitFor(() => expect(result.current.done).toEqual([]));

    act(() => result.current.toggle(first));
    act(() => result.current.reset());
    await waitFor(() => expect(result.current.done).toEqual([]));
  });

  it("starts clean on a new day", () => {
    const { result } = protocol({
      settings: {
        protocolItems: [{ id: "a", label: "A" }],
        protocolDay: "2000-01-01",
        protocolDone: ["a"],
      },
    });
    expect(result.current.done).toEqual([]);
  });

  it("drops a removed item from today's ticks", async () => {
    const { result } = protocol({
      settings: {
        protocolItems: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
        protocolDay: today,
        protocolDone: ["a", "b"],
      },
    });
    act(() => result.current.removeItem("a"));
    await waitFor(() => expect(result.current.items.map((i) => i.id)).toEqual(["b"]));
    expect(result.current.done).toEqual(["b"]);
  });
});

describe("useCreed", () => {
  it("adds, edits and deletes the user's own quotes", async () => {
    const { result } = renderHook(() => useCreed(), {
      wrapper: playbookWrapper(seededPlaybookClient()),
    });
    let id = "";
    act(() => {
      id = result.current.add("  Wait for it ", " Patience ");
    });
    await waitFor(() =>
      expect(result.current.own).toEqual([{ id, text: "Wait for it", tag: "Patience" }]),
    );
    act(() => result.current.update(id, "Wait for the plan", "Plan"));
    await waitFor(() => expect(result.current.own[0]?.text).toBe("Wait for the plan"));
    act(() => result.current.remove(id));
    await waitFor(() => expect(result.current.own).toEqual([]));
  });
});
