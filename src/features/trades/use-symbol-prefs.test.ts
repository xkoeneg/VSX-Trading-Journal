import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useSymbolPrefs } from "@/features/trades/use-symbol-prefs";

describe("useSymbolPrefs", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts with NQ as the default and nothing added or removed", () => {
    const { result } = renderHook(() => useSymbolPrefs());
    expect(result.current.defaultSymbol).toBe("NQ");
    expect(result.current.extras).toEqual([]);
    expect(result.current.hidden).toEqual([]);
  });

  it("remembers a symbol you add and the default you pick", () => {
    const first = renderHook(() => useSymbolPrefs());
    act(() => first.result.current.add("EURUSD"));
    act(() => first.result.current.setDefault("XAUUSD"));
    const again = renderHook(() => useSymbolPrefs());
    expect(again.result.current.extras).toEqual(["EURUSD"]);
    expect(again.result.current.defaultSymbol).toBe("XAUUSD");
  });

  it("removes a symbol, brings everything back, and adding again unhides it", () => {
    const { result } = renderHook(() => useSymbolPrefs());
    act(() => result.current.add("ABC"));
    act(() => result.current.remove("ABC"));
    act(() => result.current.remove("US30"));
    expect(result.current.extras).toEqual([]);
    expect(result.current.hidden).toEqual(["ABC", "US30"]);
    act(() => result.current.add("ABC"));
    expect(result.current.hidden).toEqual(["US30"]);
    act(() => result.current.restoreAll());
    expect(result.current.hidden).toEqual([]);
  });

  it("ignores broken saved data", () => {
    window.localStorage.setItem("vsx.symbol-prefs", "{nope");
    const { result } = renderHook(() => useSymbolPrefs());
    expect(result.current.defaultSymbol).toBe("NQ");
  });
});
