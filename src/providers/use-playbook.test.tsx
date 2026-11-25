import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deletePlaybookPillar,
  insertPlaybookItems,
  insertPlaybookPillars,
  savePlaybookSettings,
  upsertPlaybookItems,
} from "@/lib/supabase/playbook-queries";
import { usePlaybook } from "@/providers/use-playbook";
import { pillar, playbookWrapper, rule, seededPlaybookClient } from "@/test/playbook-test-utils";
import type { ItemInput } from "@/types/playbook";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock(
  "@/lib/supabase/playbook-queries",
  async () => (await import("@/test/fake-playbook-db")).playbookQueriesMock,
);

const input = (pillarId: string, title: string): ItemInput => ({
  pillarId,
  type: "rule",
  title,
  description: null,
  category: null,
  severity: "warning",
  iconKind: "icon",
  iconValue: null,
  color: "none",
  bullet: "bullet",
  textSize: "normal",
});

function setup(seed: Parameters<typeof seededPlaybookClient>[0]) {
  return renderHook(() => usePlaybook(), { wrapper: playbookWrapper(seededPlaybookClient(seed)) });
}

describe("usePlaybook", () => {
  beforeEach(() => vi.clearAllMocks());

  it("adds a pillar last, at once and in the database", async () => {
    const { result } = setup({ pillars: [pillar("p1", { position: 2 })] });
    act(() => result.current.addPillar({ name: "  Timing ", color: "blue", icon: "Clock" }));
    await waitFor(() =>
      expect(result.current.pillars.map((p) => p.name)).toEqual(["p1", "Timing"]),
    );
    await waitFor(() =>
      expect(insertPlaybookPillars).toHaveBeenCalledWith([
        expect.objectContaining({ name: "Timing", position: 3, color: "blue" }),
      ]),
    );
  });

  it("starts a playbook with three pillars", async () => {
    const { result } = setup({});
    act(() => result.current.addStarterPillars());
    await waitFor(() =>
      expect(result.current.pillars.map((p) => p.name)).toEqual([
        "Risk",
        "Execution",
        "Psychology",
      ]),
    );
  });

  it("puts a new rule at the end of its own pillar", async () => {
    const { result } = setup({
      pillars: [pillar("p1"), pillar("p2", { position: 1 })],
      items: [rule("a", "p1", { position: 0 }), rule("b", "p1", { position: 1 }), rule("x", "p2")],
    });
    act(() => result.current.addItem(input("p1", "New one")));
    await waitFor(() =>
      expect(result.current.itemsOf("p1").map((i) => i.title)).toEqual(["a", "b", "New one"]),
    );
    expect(insertPlaybookItems).toHaveBeenCalledWith([
      expect.objectContaining({ title: "New one", pillarId: "p1", position: 2 }),
    ]);
  });

  it("keeps a rule's place when edited, and sends it to the end when it moves to another pillar", async () => {
    const { result } = setup({
      pillars: [pillar("p1"), pillar("p2", { position: 1 })],
      items: [rule("a", "p1", { position: 0 }), rule("b", "p1", { position: 1 }), rule("x", "p2")],
    });
    act(() => result.current.updateItem("b", { title: "Renamed" }));
    await waitFor(() => expect(result.current.itemsOf("p1")[1]?.title).toBe("Renamed"));
    expect(upsertPlaybookItems).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "b", position: 1 }),
    ]);

    act(() => result.current.updateItem("a", { pillarId: "p2" }));
    await waitFor(() => expect(result.current.itemsOf("p2").map((i) => i.id)).toEqual(["x", "a"]));
    expect(upsertPlaybookItems).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "a", pillarId: "p2", position: 1 }),
    ]);
  });

  it("deletes a pillar together with its rules", async () => {
    const { result } = setup({
      pillars: [pillar("p1"), pillar("p2", { position: 1 })],
      items: [rule("a", "p1"), rule("x", "p2")],
    });
    act(() => result.current.removePillar("p1"));
    await waitFor(() => expect(result.current.pillars.map((p) => p.id)).toEqual(["p2"]));
    expect(result.current.itemsOf("p1")).toEqual([]);
    await waitFor(() => expect(deletePlaybookPillar).toHaveBeenCalledWith("p1"));
  });

  it("saves the layout choice", async () => {
    const { result } = setup({});
    expect(result.current.pillarsPerRow).toBe(2);
    act(() => result.current.setPillarsPerRow(3));
    await waitFor(() => expect(result.current.pillarsPerRow).toBe(3));
    await waitFor(() => expect(savePlaybookSettings).toHaveBeenCalledWith({ pillarsPerRow: 3 }));
  });
});
