import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TradeFormFields } from "@/features/trades/trade-form-fields";
import { useTradeFormState } from "@/features/trades/use-trade-form-state";
import { TradesProvider } from "@/providers/trades-provider";
import { queryWrapper, seededQueryClient } from "@/test/provider-test-utils";
import type { Account } from "@/types/account";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock("@/lib/supabase/queries", async () => (await import("@/test/fake-db")).queriesMock);
vi.mock("@/lib/supabase/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage")>()),
  removeScreenshotsQuietly: vi.fn(() => Promise.resolve()),
}));

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const accounts = [{ id: "a1", name: "Main" }] as Account[];

function Form() {
  const state = useTradeFormState(null);
  return (
    <form data-testid="form">
      <TradeFormFields
        trade={null}
        state={state}
        accounts={accounts}
        defaultAccountId="a1"
        nextNumberFor={() => 12}
        chartCount={0}
        charts={<p>charts</p>}
      />
    </form>
  );
}

function renderForm() {
  const Wrapper = queryWrapper(seededQueryClient(), ({ children }) => (
    <TradesProvider>{children}</TradesProvider>
  ));
  return render(<Form />, { wrapper: Wrapper });
}

const posted = () => new FormData(screen.getByTestId("form") as HTMLFormElement);

describe("TradeFormFields", () => {
  it("starts on the Trade tab with the next trade number", () => {
    renderForm();
    expect((screen.getByLabelText("Symbol") as HTMLInputElement).value).toBe("");
    expect(posted().get("tradeNumber")).toBe("12");
    expect(posted().get("rules")).toBe("");
  });

  it("works out R:R from the P&L and the risk", () => {
    renderForm();
    expect(screen.getByText("--")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("P&L ($)"), { target: { value: "300" } });
    fireEvent.change(screen.getByLabelText("Risk ($)"), { target: { value: "100" } });
    expect(screen.queryByText("--")).toBeNull();
    expect(screen.getByText(/3/, { selector: "div.num" })).toBeTruthy();
  });

  it("keeps the fields of the other tabs in the form while they are hidden", () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("P&L ($)"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Reflection" }));
    fireEvent.change(screen.getByLabelText("Lessons learned"), { target: { value: "Wait" } });
    fireEvent.click(screen.getByRole("button", { name: "Trade" }));
    const data = posted();
    expect(data.get("pnl")).toBe("50");
    expect(data.get("lessons")).toBe("Wait");
  });

  it("shows how much is filled in on a tab", () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Reflection" }));
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "Good" } });
    expect(screen.getByRole("button", { name: "Reflection · 1" })).toBeTruthy();
  });
});
