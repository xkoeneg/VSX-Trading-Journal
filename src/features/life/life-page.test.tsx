import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LifePage } from "@/features/life/life-page";
import { addDays } from "@/lib/life";
import { dateToDay } from "@/lib/trades";
import { lifeWrapper, seededLifeClient, testConfig } from "@/test/life-test-utils";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock(
  "@/lib/supabase/life-queries",
  async () => (await import("@/test/fake-life-db")).lifeQueriesMock,
);

// Radix (Select) measures its trigger; jsdom has no ResizeObserver.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const today = dateToDay(new Date());

function show(seed: Parameters<typeof seededLifeClient>[0] = {}) {
  const Wrapper = lifeWrapper(seededLifeClient(seed));
  return render(
    <Wrapper>
      <LifePage />
    </Wrapper>,
  );
}
const running = (startDate = today) => ({ config: testConfig(startDate), startDate });

describe("LifePage with no challenge", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers to configure one, and templates to start from", () => {
    show();
    expect(screen.getByText("No active challenge yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Monk Mode/ })).toBeTruthy();
  });

  it("starts a challenge from a template", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: /Monk Mode/ }));
    const dialog = await screen.findByRole("dialog", { name: "Configure challenge" });
    expect((within(dialog).getByLabelText("Title") as HTMLInputElement).value).toBe("Monk Mode");
    fireEvent.click(within(dialog).getByRole("button", { name: "Start challenge" }));
    expect(await screen.findByText("Active challenge")).toBeTruthy();
    expect(screen.getByText(/Day 1/)).toBeTruthy();
  });

  it("needs only a daily item: weekly routines are never required", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Configure challenge" }));
    const dialog = await screen.findByRole("dialog", { name: "Configure challenge" });
    const start = within(dialog).getByRole("button", { name: "Start challenge" });
    fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Simple" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Add category/ }));
    fireEvent.change(within(dialog).getByLabelText("Category name"), { target: { value: "Body" } });
    // A category with no items says what is missing, by name, and is not enough.
    expect(within(dialog).getByText("Add at least one item to “Body”.")).toBeTruthy();
    expect(start).toHaveProperty("disabled", true);
    // A typed item counts once it is added with "+" (or Enter), not just by leaving the box.
    const box = within(dialog).getByLabelText("New item in Body");
    fireEvent.change(box, { target: { value: "Run" } });
    fireEvent.blur(box);
    expect(start).toHaveProperty("disabled", true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Add to Body" }));
    await waitFor(() => expect(start).toHaveProperty("disabled", false));
    expect(within(dialog).queryByText("Weekly routines")).toBeTruthy(); // the switch, still off
    expect(within(dialog).getByRole("switch").getAttribute("aria-checked")).toBe("false");
  });

  it("cannot start a challenge without a name or an item", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Configure challenge" }));
    const dialog = await screen.findByRole("dialog", { name: "Configure challenge" });
    expect(within(dialog).getByRole("button", { name: "Start challenge" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(within(dialog).getByText("Give the challenge a name.")).toBeTruthy();
  });
});

describe("LifePage with a running challenge", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the challenge and ticks items off", async () => {
    show(running());
    expect(screen.getByText("Monk Mode")).toBeTruthy();
    expect(screen.getByText("“Stay the course.”")).toBeTruthy();
    const gym = screen.getByRole("checkbox", { name: "Workout" });
    expect(gym.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(gym);
    await waitFor(() => expect(gym.getAttribute("aria-checked")).toBe("true"));
    expect(screen.getAllByText("1/2").length).toBeGreaterThan(0);
  });

  it("completes the whole day at once", async () => {
    show(running());
    fireEvent.click(screen.getByRole("button", { name: /Complete all/ }));
    await waitFor(() =>
      expect(
        screen.getByRole("checkbox", { name: "Drink water" }).getAttribute("aria-checked"),
      ).toBe("true"),
    );
    expect(screen.getByRole("button", { name: "Day 1: Complete" })).toBeTruthy();
  });

  it("saves a failed day with a re-check token and takes it back", async () => {
    show(running(addDays(today, -2)));
    fireEvent.click(screen.getByRole("button", { name: "Day 1: Failed" }));
    const dialog = await screen.findByRole("dialog", { name: "Day 1" });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Use 1 re-check token \(1 left\)/ }),
    );
    fireEvent.change(within(dialog).getByLabelText("Note (optional)"), {
      target: { value: "slept badly" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Confirm re-check/ }));
    expect(await within(dialog).findByText("Re-checked")).toBeTruthy();
    expect(within(dialog).getByText("slept badly")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: /Undo re-check/ }));
    expect(await within(dialog).findByText("Failed")).toBeTruthy();
  });

  it("never lets editing the checklist turn a failed day green", async () => {
    show(running(addDays(today, -2)));
    fireEvent.click(screen.getByRole("button", { name: "Day 1: Failed" }));
    const dialog = await screen.findByRole("dialog", { name: "Day 1" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Edit checklist" }));
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Workout" }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole("checkbox", { name: "Workout" }).getAttribute("aria-checked"),
      ).toBe("true"),
    );
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Drink water" }));
    expect(await within(dialog).findByText(/Spend 1 re-check token/)).toBeTruthy();
    expect(
      within(dialog).getByRole("checkbox", { name: "Drink water" }).getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("edits the title and motto without touching the days", async () => {
    show(running());
    fireEvent.click(screen.getByRole("button", { name: "Edit challenge" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit challenge" });
    expect(within(dialog).queryByText("Length")).toBeNull();
    expect(within(dialog).queryByLabelText("Re-check tokens")).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Iron Mind" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Iron Mind")).toBeTruthy();
  });

  it("asks to type RESET before a new challenge replaces the running one", async () => {
    show(running());
    fireEvent.click(screen.getByRole("button", { name: "New challenge" }));
    const dialog = await screen.findByRole("dialog", { name: "Configure challenge" });
    fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Fresh start" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Add category/ }));
    fireEvent.change(within(dialog).getByLabelText("Category name"), { target: { value: "Body" } });
    fireEvent.change(within(dialog).getByLabelText("New item in Body"), {
      target: { value: "Run" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add to Body" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Start challenge" }));
    const guard = await screen.findByRole("dialog", { name: "Active challenge in progress" });
    const confirm = within(guard).getByRole("button", { name: /Confirm & reset challenge/ });
    expect(confirm).toHaveProperty("disabled", true);
    fireEvent.change(within(guard).getByLabelText("Type RESET to confirm"), {
      target: { value: "reset" },
    });
    expect(confirm).toHaveProperty("disabled", true); // case matters
    fireEvent.change(within(guard).getByLabelText("Type RESET to confirm"), {
      target: { value: "RESET" },
    });
    fireEvent.click(confirm);
    expect(await screen.findByText("Fresh start")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Run" })).toBeTruthy();
  });

  it("adds a weekly routine later in Edit, from today, with the length and tokens locked", async () => {
    show(running());
    fireEvent.click(screen.getByRole("button", { name: "Edit challenge" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit challenge" });
    fireEvent.click(within(dialog).getByRole("switch"));
    const box = within(dialog).getByLabelText("New item in weekly routines");
    fireEvent.change(box, { target: { value: "Weekly review" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add to weekly routines" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Sat" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // The old setup's length and tokens are untouched.
    expect(screen.getAllByText(/\/ 10/).length).toBeGreaterThan(0);
  });
});
