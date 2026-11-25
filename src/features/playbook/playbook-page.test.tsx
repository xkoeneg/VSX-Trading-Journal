import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlaybookPage } from "@/features/playbook/playbook-page";
import {
  deletePlaybookItem,
  insertPlaybookItems,
  insertPlaybookPillars,
  savePlaybookSettings,
} from "@/lib/supabase/playbook-queries";
import {
  pillar,
  playbookWrapper,
  rule,
  seededPlaybookClient,
  strategy,
} from "@/test/playbook-test-utils";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock(
  "@/lib/supabase/playbook-queries",
  async () => (await import("@/test/fake-playbook-db")).playbookQueriesMock,
);

function show(seed: Parameters<typeof seededPlaybookClient>[0]) {
  const Wrapper = playbookWrapper(seededPlaybookClient(seed));
  return render(
    <Wrapper>
      <PlaybookPage />
    </Wrapper>,
  );
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("PlaybookPage", () => {
  it("offers a ready-made start when the playbook is empty", async () => {
    show({});
    expect(screen.getByText("Build your playbook")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start with 3 pillars" }));
    await waitFor(() =>
      expect(insertPlaybookPillars).toHaveBeenCalledWith([
        expect.objectContaining({ name: "Risk" }),
        expect.objectContaining({ name: "Execution" }),
        expect.objectContaining({ name: "Psychology" }),
      ]),
    );
  });

  it("shows each pillar with its rules, the rule count and each rule's severity", () => {
    show({
      pillars: [pillar("p1", { name: "Sizing" })],
      items: [
        rule("a", "p1", { title: "Never move my stop", severity: "critical", position: 0 }),
        rule("d", "p1", { type: "divider", title: "Entries", position: 1 }),
        rule("b", "p1", {
          title: "Wait for the retest",
          description: "It cost me $450",
          position: 2,
        }),
      ],
    });
    expect(screen.getByText("Sizing")).toBeTruthy();
    expect(screen.getByText("2 rules")).toBeTruthy();
    expect(screen.getByText("Never move my stop")).toBeTruthy();
    expect(screen.getByText("Critical")).toBeTruthy();
    expect(screen.getByText("It cost me $450")).toBeTruthy();
    expect(screen.getByDisplayValue("Entries")).toBeTruthy();
  });

  it("asks before deleting a rule, then deletes it", async () => {
    show({
      pillars: [pillar("p1", { name: "Sizing" })],
      items: [rule("a", "p1", { title: "Never move my stop" })],
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete rule Never move my stop" }));
    expect(screen.getByText("Delete “Never move my stop”?")).toBeTruthy();
    expect(deletePlaybookItem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deletePlaybookItem).toHaveBeenCalledWith("a"));
  });

  it("adds a rule from the page header", async () => {
    show({ pillars: [pillar("p1", { name: "Sizing" })] });
    fireEvent.click(screen.getByRole("button", { name: "Add rule" }));
    const dialog = screen.getByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Add rule" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Rule title"), {
      target: { value: "No revenge trades" },
    });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await waitFor(() =>
      expect(insertPlaybookItems).toHaveBeenCalledWith([
        expect.objectContaining({
          type: "rule",
          title: "No revenge trades",
          pillarId: "p1",
          severity: "warning",
        }),
      ]),
    );
  });

  it("offers the empty sections their first step", async () => {
    show({});
    expect(screen.getByText("Add your first strategy")).toBeTruthy();
    expect(screen.getByText("Daily Creed")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use the basics" }));
    await waitFor(() =>
      expect(savePlaybookSettings).toHaveBeenCalledWith({
        protocolItems: expect.arrayContaining([
          expect.objectContaining({ label: "Read my rules" }),
        ]),
      }),
    );
  });

  it("shows the strategies in order, each with its step count", () => {
    show({
      strategies: [
        strategy("a", {
          title: "Opening range",
          position: 0,
          steps: [{ id: "s", title: "Wait", notes: "", images: [] }],
        }),
        strategy("b", { title: "Liquidity sweep", position: 1 }),
      ],
    });
    const titles = screen.getAllByText(/Opening range|Liquidity sweep/).map((n) => n.textContent);
    expect(titles).toEqual(["Opening range", "Liquidity sweep"]);
    expect(screen.getByText(/1 step · 0 pictures/)).toBeTruthy();
  });

  it("ticks a protocol item and shows the progress", async () => {
    show({
      settings: {
        protocolItems: [
          { id: "a", label: "Read my rules" },
          { id: "b", label: "Mark my levels" },
        ],
      },
    });
    expect(screen.getByText("0 of 2 ready")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Read my rules" }));
    // The list updates a moment after the click (Query tells the screen asynchronously).
    expect(await screen.findByText("1 of 2 ready")).toBeTruthy();
  });
});
