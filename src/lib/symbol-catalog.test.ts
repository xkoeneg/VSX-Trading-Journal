import { describe, expect, it } from "vitest";
import { CATALOG_TICKERS, SYMBOL_CATALOG } from "@/lib/symbol-catalog";

describe("symbol catalog", () => {
  it("has no ticker twice", () => {
    const all = SYMBOL_CATALOG.flatMap((g) => g.symbols.map((s) => s.symbol));
    expect(new Set(all).size).toBe(all.length);
    expect(CATALOG_TICKERS.size).toBe(all.length);
  });

  it("has the symbols the journal starts with", () => {
    for (const s of ["NQ", "XAUUSD", "US30", "SPX500"]) expect(CATALOG_TICKERS.has(s)).toBe(true);
  });
});
