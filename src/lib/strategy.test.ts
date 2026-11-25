import { describe, expect, it } from "vitest";
import { anotherQuote, emphasise, isOwnQuote, quoteOfTheDay, STARTER_QUOTES } from "@/lib/creed";
import { doneToday } from "@/lib/protocol";
import { cleanStrategy, moveBefore, shiftAt, strategyImages } from "@/lib/strategy";

const key = (s: string) => s;

describe("reordering", () => {
  it("moves an entry to the place of another (drag and drop)", () => {
    expect(moveBefore(["a", "b", "c", "d"], key, "d", "b")).toEqual(["a", "d", "b", "c"]);
    expect(moveBefore(["a", "b", "c"], key, "a", "c")).toEqual(["b", "c", "a"]);
    expect(moveBefore(["a", "b"], key, "a", "zzz")).toEqual(["a", "b"]);
  });

  it("moves one place with the arrows and stops at the ends", () => {
    expect(shiftAt(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(shiftAt(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    expect(shiftAt(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
    expect(shiftAt(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"]);
  });
});

describe("strategies", () => {
  it("trims the text and drops a blank summary and a blank examples note", () => {
    const clean = cleanStrategy({
      id: "s",
      title: "  Opening range ",
      summary: "   ",
      images: [],
      exampleNotes: "  \n ",
      steps: [{ id: "x", title: " Wait ", notes: " for it ", images: [] }],
    });
    expect(clean.title).toBe("Opening range");
    expect(clean.summary).toBeNull();
    expect(clean.exampleNotes).toBeNull();
    expect(clean.steps[0]).toMatchObject({ title: "Wait", notes: "for it" });
  });

  it("keeps a real examples note, trimmed", () => {
    const clean = cleanStrategy({
      id: "s",
      title: "x",
      summary: null,
      images: [],
      exampleNotes: "  Look for the sweep.  ",
      steps: [],
    });
    expect(clean.exampleNotes).toBe("Look for the sweep.");
  });

  it("lists every picture of a strategy, examples first", () => {
    expect(
      strategyImages({
        images: ["a", "b"],
        steps: [
          { id: "1", title: "", notes: "", images: ["c"] },
          { id: "2", title: "", notes: "", images: ["d", "e"] },
        ],
      }),
    ).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("creed", () => {
  it("gives the same quote all day and another one the next day", () => {
    const a = quoteOfTheDay(STARTER_QUOTES, "2026-11-12");
    expect(quoteOfTheDay(STARTER_QUOTES, "2026-11-12")).toBe(a);
    expect(quoteOfTheDay(STARTER_QUOTES, "2026-11-13")).not.toBe(a);
  });

  it("shuffles to a different quote", () => {
    const current = STARTER_QUOTES[0]!;
    for (const r of [0, 0.5, 0.99]) {
      expect(anotherQuote(STARTER_QUOTES, current.id, () => r).id).not.toBe(current.id);
    }
  });

  it("only the user's own quotes can be changed", () => {
    expect(isOwnQuote(STARTER_QUOTES[0]!)).toBe(false);
    expect(isOwnQuote({ id: "abc", text: "x", tag: "" })).toBe(true);
  });

  it("marks the key words of a quote", () => {
    const parts = emphasise("Protect the account and wait for the plan");
    expect(parts.filter((p) => p.strong).map((p) => p.text)).toEqual([
      "Protect",
      "account",
      "wait",
      "plan",
    ]);
    expect(parts.map((p) => p.text).join("")).toBe("Protect the account and wait for the plan");
  });
});

describe("pre-session protocol", () => {
  const base = {
    protocolItems: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ],
    protocolDay: "2026-11-12",
    protocolDone: ["a", "gone"],
  };

  it("counts today's ticks, and ignores items that were removed", () => {
    expect(doneToday(base, "2026-11-12")).toEqual(["a"]);
  });

  it("starts clean on another day", () => {
    expect(doneToday(base, "2026-11-13")).toEqual([]);
  });
});
