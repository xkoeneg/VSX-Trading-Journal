import { describe, expect, it } from "vitest";
import {
  groupItems,
  inputFromDraft,
  isDraftReady,
  newRuleDraft,
  nextPosition,
  ruleCount,
  ruleNumbers,
} from "@/lib/playbook";
import type { PlaybookItem } from "@/types/playbook";

const item = (id: string, position: number, over: Partial<PlaybookItem> = {}): PlaybookItem => ({
  id,
  pillarId: "p1",
  type: "rule",
  title: id,
  description: null,
  category: null,
  severity: "warning",
  iconKind: "icon",
  iconValue: null,
  color: "none",
  bullet: "bullet",
  textSize: "normal",
  position,
  ...over,
});

describe("playbook helpers", () => {
  it("numbers the rules of a pillar and starts again after a divider", () => {
    const items = [item("a", 0), item("b", 1), item("d", 2, { type: "divider" }), item("c", 3)];
    const numbers = ruleNumbers(items);
    expect([numbers.get("a"), numbers.get("b"), numbers.get("c")]).toEqual([1, 2, 1]);
    expect(numbers.has("d")).toBe(false);
    expect(ruleCount(items)).toBe(3);
  });

  it("groups by pillar, each group in its saved order", () => {
    const groups = groupItems([item("b", 1), item("x", 0, { pillarId: "p2" }), item("a", 0)]);
    expect(groups.get("p1")?.map((i) => i.id)).toEqual(["a", "b"]);
    expect(groups.get("p2")?.map((i) => i.id)).toEqual(["x"]);
  });

  it("puts a new entry after the last one", () => {
    expect(nextPosition([])).toBe(0);
    expect(nextPosition([{ position: 0 }, { position: 4 }])).toBe(5);
  });

  it("needs a pillar and a title before a rule can be saved", () => {
    expect(isDraftReady(newRuleDraft(""))).toBe(false);
    expect(isDraftReady({ ...newRuleDraft("p1"), title: "   " })).toBe(false);
    expect(isDraftReady({ ...newRuleDraft("p1"), title: "No revenge trades" })).toBe(true);
  });

  it("trims the text and turns blank optional fields into nothing", () => {
    const input = inputFromDraft({
      ...newRuleDraft("p1"),
      title: "  No revenge trades ",
      description: "   ",
      category: " Mindset ",
    });
    expect(input).toMatchObject({
      type: "rule",
      pillarId: "p1",
      title: "No revenge trades",
      description: null,
      category: "Mindset",
      severity: "warning",
    });
  });
});
