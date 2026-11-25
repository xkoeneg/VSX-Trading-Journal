import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  itemFromRow,
  itemToRow,
  settingsFromRow,
  settingsToRow,
  strategyFromRow,
  strategyToRow,
  type PlaybookItemRow,
} from "@/lib/supabase/playbook-mappers";

const row: PlaybookItemRow = {
  id: "i1",
  pillar_id: "p1",
  item_type: "rule",
  title: "No revenge trades",
  description: "Wait ten minutes",
  category: null,
  severity: "critical",
  icon_kind: "emoji",
  icon_value: "🛑",
  color: "red",
  bullet_style: "number",
  text_size: "large",
  position: 3,
};

describe("playbook mappers", () => {
  it("reads a row and writes it back unchanged", () => {
    expect(itemToRow(itemFromRow(row))).toEqual(row);
  });

  it("shows a value it doesn't know as the default instead of breaking", () => {
    const item = itemFromRow({
      ...row,
      item_type: "banana",
      severity: "huge",
      icon_kind: "x",
      color: "teal",
      bullet_style: "star",
      text_size: "giant",
    });
    expect(item).toMatchObject({
      type: "rule",
      severity: "warning",
      iconKind: "icon",
      color: "none",
      bullet: "bullet",
      textSize: "normal",
    });
  });

  it("uses the default settings when nothing is saved or the layout value is off", () => {
    const row = {
      pillars_per_row: 7,
      quotes: null,
      protocol_items: "nope",
      protocol_day: null,
      protocol_done: null,
    };
    expect(settingsFromRow(null)).toEqual(DEFAULT_SETTINGS);
    expect(settingsFromRow(row)).toEqual(DEFAULT_SETTINGS);
    expect(settingsFromRow({ ...row, pillars_per_row: 3 }).pillarsPerRow).toBe(3);
  });

  it("reads the saved lists and skips entries that are not usable", () => {
    const settings = settingsFromRow({
      pillars_per_row: 2,
      quotes: [{ id: "q1", text: "Wait", tag: "Patience" }, { id: "", text: "x" }, 5],
      protocol_items: [{ id: "i1", label: "Calendar" }, { label: "no id" }],
      protocol_day: "2026-11-12",
      protocol_done: ["i1", 3],
    });
    expect(settings.quotes).toEqual([{ id: "q1", text: "Wait", tag: "Patience" }]);
    expect(settings.protocolItems).toEqual([{ id: "i1", label: "Calendar" }]);
    expect(settings.protocolDone).toEqual(["i1"]);
  });

  it("reads a strategy with steps and writes it back unchanged", () => {
    const row = {
      id: "s1",
      title: "Opening range",
      summary: null,
      images: ["u/s1/a.png"],
      example_notes: "Look for the sweep, then the shift.",
      steps: [{ id: "st1", title: "Wait", notes: "for the break", images: ["u/s1/b.png"] }],
      position: 1,
    };
    expect(strategyToRow(strategyFromRow(row))).toEqual(row);
  });

  it("writes only the settings that changed", () => {
    expect(settingsToRow({ pillarsPerRow: 3 })).toEqual({ pillars_per_row: 3 });
    expect(settingsToRow({ protocolDay: "2026-11-12", protocolDone: [] })).toEqual({
      protocol_day: "2026-11-12",
      protocol_done: [],
    });
  });
});
