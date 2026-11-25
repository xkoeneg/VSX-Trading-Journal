import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteTradeScreenshots,
  insertTradeScreenshots,
  updateScreenshotPositions,
} from "@/lib/supabase/queries";
import { removeScreenshotsQuietly } from "@/lib/supabase/storage";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import { queryWrapper, seededQueryClient } from "@/test/provider-test-utils";
import type { TradeScreenshot } from "@/types/trading";

vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "test-user" }) }));
vi.mock("@/lib/supabase/queries", async () => (await import("@/test/fake-db")).queriesMock);
vi.mock("@/lib/supabase/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage")>()),
  removeScreenshotsQuietly: vi.fn(() => Promise.resolve()),
}));

const shot = (id: string, tradeId = "t1", timeframe: TradeScreenshot["timeframe"] = "result") => ({
  id,
  tradeId,
  timeframe,
  path: `test-user/${id}.png`,
  position: 0,
});

function setup(screenshots: TradeScreenshot[] = []) {
  const client = seededQueryClient({ screenshots });
  return renderHook(() => useTradeScreenshots(), {
    wrapper: queryWrapper(client, ({ children }) => <>{children}</>),
  });
}

describe("useTradeScreenshots", () => {
  beforeEach(() => vi.clearAllMocks());

  it("groups a trade's screenshots, Execution/Result first", () => {
    const { result } = setup([shot("a", "t1", "4h"), shot("b", "t1", "result"), shot("c", "t2")]);
    expect(result.current.byTrade.get("t1")?.map((s) => s.id)).toEqual(["b", "a"]);
    expect(result.current.byTrade.get("t2")?.map((s) => s.id)).toEqual(["c"]);
  });

  it("adds screenshots at once and saves them", async () => {
    const { result } = setup();
    act(() => result.current.save([shot("a")], []));
    await waitFor(() => expect(result.current.byTrade.get("t1")).toHaveLength(1));
    await waitFor(() => expect(insertTradeScreenshots).toHaveBeenCalledWith([shot("a")]));
  });

  it("removes screenshots and then deletes their files", async () => {
    const { result } = setup([shot("a"), shot("b")]);
    act(() => result.current.save([], ["a"]));
    await waitFor(() => expect(result.current.byTrade.get("t1")?.map((s) => s.id)).toEqual(["b"]));
    await waitFor(() => expect(deleteTradeScreenshots).toHaveBeenCalledWith(["a"]));
    await waitFor(() => expect(removeScreenshotsQuietly).toHaveBeenCalledWith(["test-user/a.png"]));
  });

  it("keeps the order the user set inside a timeframe, and saves moved pictures", async () => {
    const { result } = setup([
      { ...shot("a", "t1", "4h"), position: 0 },
      { ...shot("b", "t1", "4h"), position: 1 },
    ]);
    expect(result.current.byTrade.get("t1")?.map((s) => s.id)).toEqual(["a", "b"]);
    act(() =>
      result.current.save(
        [],
        [],
        [
          { id: "a", position: 1 },
          { id: "b", position: 0 },
        ],
      ),
    );
    await waitFor(() =>
      expect(result.current.byTrade.get("t1")?.map((s) => s.id)).toEqual(["b", "a"]),
    );
    await waitFor(() => expect(updateScreenshotPositions).toHaveBeenCalledTimes(1));
  });

  it("does nothing when there is nothing to add or remove", () => {
    const { result } = setup();
    act(() => result.current.save([], []));
    expect(insertTradeScreenshots).not.toHaveBeenCalled();
    expect(deleteTradeScreenshots).not.toHaveBeenCalled();
  });
});
