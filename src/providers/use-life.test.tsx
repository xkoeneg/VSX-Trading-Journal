import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveLife } from "@/lib/supabase/life-queries";
import { dateToDay } from "@/lib/trades";
import { useLife } from "@/providers/use-life";
import { lifeWrapper, seededLifeClient, testConfig } from "@/test/life-test-utils";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock(
  "@/lib/supabase/life-queries",
  async () => (await import("@/test/fake-life-db")).lifeQueriesMock,
);

const today = dateToDay(new Date());
const setup = (seed: Parameters<typeof seededLifeClient>[0] = {}) =>
  renderHook(() => useLife(), { wrapper: lifeWrapper(seededLifeClient(seed)) });
const running = () => ({ config: testConfig(today), startDate: today });

describe("useLife", () => {
  beforeEach(() => vi.clearAllMocks());

  it("has no challenge until one is started", () => {
    const { result } = setup();
    expect(result.current.state.startDate).toBeNull();
    expect(result.current.stats.grid).toEqual([]);
  });

  it("starts a challenge today, at once and in the database", async () => {
    const { result } = setup();
    act(() => void result.current.start(testConfig("")));
    await waitFor(() => expect(result.current.state.startDate).toBe(today));
    expect(result.current.stats.grid).toHaveLength(10);
    await waitFor(() =>
      expect(saveLife).toHaveBeenCalledWith(
        expect.objectContaining({ startDate: today, config: expect.anything(), logs: {} }),
      ),
    );
  });

  it("ticks items, saving only the logs", async () => {
    const { result } = setup(running());
    act(() => void result.current.toggle(today, "gym"));
    await waitFor(() => expect(result.current.stats.today).toEqual({ done: 1, total: 2 }));
    await waitFor(() => expect(saveLife).toHaveBeenCalledOnce());
    expect(Object.keys(vi.mocked(saveLife).mock.calls[0]![0])).toEqual(["logs"]);
    act(() => void result.current.completeAll(today));
    await waitFor(() => expect(result.current.stats.completed).toBe(1));
  });

  it("two quick ticks never undo each other", async () => {
    const { result } = setup(running());
    act(() => {
      result.current.toggle(today, "gym");
      result.current.toggle(today, "water");
    });
    await waitFor(() => expect(result.current.stats.today).toEqual({ done: 2, total: 2 }));
  });

  it("saves a preset, overwrites it and deletes it", async () => {
    const { result } = setup(running());
    act(() => void result.current.savePreset(" My setup ", testConfig(today)));
    await waitFor(() =>
      expect(result.current.state.presets.map((p) => p.name)).toEqual(["My setup"]),
    );
    const id = result.current.state.presets[0]!.id;
    act(() => void result.current.overwritePreset(id, { ...testConfig(today), title: "Changed" }));
    await waitFor(() => expect(result.current.state.presets[0]?.config.title).toBe("Changed"));
    act(() => void result.current.deletePreset(id));
    await waitFor(() => expect(result.current.state.presets).toEqual([]));
  });

  it("resets the progress but keeps the setup", async () => {
    const { result } = setup({
      ...running(),
      startDate: "2020-01-01",
      logs: { "2020-01-01": { done: ["gym"], recheck: false, reason: null, note: null } },
    });
    act(() => void result.current.reset());
    await waitFor(() => expect(result.current.state.startDate).toBe(today));
    expect(result.current.state.logs).toEqual({});
    expect(result.current.state.config.title).toBe("Monk Mode");
  });
});
