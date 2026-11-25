import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBrokerTime } from "@/features/trades/use-broker-time";

describe("useBrokerTime", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts on GMT+3", () => {
    const { result } = renderHook(() => useBrokerTime());
    expect(result.current[0]).toBe(3);
  });

  it("remembers the choice, including auto", () => {
    const first = renderHook(() => useBrokerTime());
    act(() => first.result.current[1](2));
    expect(renderHook(() => useBrokerTime()).result.current[0]).toBe(2);
    act(() => first.result.current[1]("auto"));
    expect(renderHook(() => useBrokerTime()).result.current[0]).toBe("auto");
  });

  it("ignores junk saved data", () => {
    window.localStorage.setItem("vsx.broker-time", "huh");
    expect(renderHook(() => useBrokerTime()).result.current[0]).toBe(3);
  });
});
