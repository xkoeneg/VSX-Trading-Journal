import { describe, expect, it } from "vitest";
import { formatPercent, formatR, formatUsd } from "@/lib/format";

describe("format helpers", () => {
  it("formats USD with optional sign", () => {
    expect(formatUsd(1240)).toBe("$1,240");
    expect(formatUsd(1240, { showSign: true })).toBe("+$1,240");
    expect(formatUsd(-320, { showSign: true })).toBe("−$320");
    expect(formatUsd(0, { showSign: true })).toBe("$0");
    expect(formatUsd(4943.36, { decimals: 2 })).toBe("$4,943.36");
    expect(formatUsd(104820, { decimals: 2 })).toBe("$104,820.00");
  });

  it("formats percent without sign", () => {
    expect(formatPercent(-1.236)).toBe("1.24%");
  });

  it("formats R multiples", () => {
    expect(formatR(2.4)).toBe("+2.4R");
    expect(formatR(-1)).toBe("-1R");
  });
});
