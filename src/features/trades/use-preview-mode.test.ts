import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { usePreviewMode } from "@/features/trades/use-preview-mode";

describe("usePreviewMode", () => {
  beforeEach(() => window.localStorage.clear());

  it("opens in the center until you choose otherwise", () => {
    const { result } = renderHook(() => usePreviewMode());
    expect(result.current[0]).toBe("center");
  });

  it("remembers the side panel", () => {
    const first = renderHook(() => usePreviewMode());
    act(() => first.result.current[1]("side"));
    expect(first.result.current[0]).toBe("side");
    const again = renderHook(() => usePreviewMode());
    expect(again.result.current[0]).toBe("side");
  });

  it("ignores junk saved data", () => {
    window.localStorage.setItem("vsx.trade-preview-mode", "huh");
    const { result } = renderHook(() => usePreviewMode());
    expect(result.current[0]).toBe("center");
  });
});
