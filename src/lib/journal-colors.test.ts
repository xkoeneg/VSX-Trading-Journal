import { describe, expect, it } from "vitest";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { JOURNAL_COLORS } from "@/types/trading";

describe("journal colours", () => {
  it("has a style for every colour", () => {
    for (const color of JOURNAL_COLORS) {
      expect(JOURNAL_COLOR_STYLES[color].dot).not.toBe("");
      expect(JOURNAL_COLOR_STYLES[color].chip).not.toBe("");
    }
  });

  it("uses only theme tokens, never a hard-coded colour", () => {
    for (const color of JOURNAL_COLORS) {
      expect(JOURNAL_COLOR_STYLES[color].chip).not.toMatch(/#|\[|rgb|hsl|oklch/);
    }
  });
});
