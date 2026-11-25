import { describe, expect, it } from "vitest";
import {
  classifyMtHeaders,
  normalizeMtSymbol,
  parseMtNumber,
  parseMtTimestamp,
  rowToMtTrade,
  type MtTrade,
} from "@/lib/mt-fields";

const MT4_HEADERS = [
  "Ticket",
  "Open Time",
  "Type",
  "Size",
  "Item",
  "Price",
  "S / L",
  "T / P",
  "Close Time",
  "Price",
  "Commission",
  "Taxes",
  "Swap",
  "Profit",
];

const trade = (cells: string[], offset?: number | "auto"): MtTrade => {
  const roles = classifyMtHeaders(MT4_HEADERS);
  const result =
    offset === undefined ? rowToMtTrade(cells, roles) : rowToMtTrade(cells, roles, offset);
  if (result === null || !("trade" in result)) throw new Error("not a trade");
  return result.trade;
};

const row = [
  "1001",
  "2026.09.09 16:31:00",
  "sell",
  "1.00",
  "NAS100.X",
  "29415.59",
  "29451.44",
  "29306.99",
  "2026.09.09 16:34:30",
  "29400.00",
  "-7.00",
  "0.00",
  "0.00",
  "-35.49",
];

describe("parseMtTimestamp", () => {
  it("reads the broker's clock (GMT+3 unless told otherwise) as the real moment", () => {
    expect(parseMtTimestamp("2026.09.09 16:31:00")).toBe("2026-09-09T13:31:00.000Z");
    expect(parseMtTimestamp("2026.09.09 16:31")).toBe("2026-09-09T13:31:00.000Z");
    expect(parseMtTimestamp("2026-09-09 16:31:45")).toBe("2026-09-09T13:31:45.000Z");
  });

  it("shows up as 9:31 PM on a Philippine clock", () => {
    expect(parseMtTimestamp("2026.09.09 16:31:00")).toBe(
      new Date("2026-09-09T21:31:00+08:00").toISOString(),
    );
  });

  it("uses the offset it is given", () => {
    expect(parseMtTimestamp("2026.09.09 16:31:00", 2)).toBe("2026-09-09T14:31:00.000Z");
    expect(parseMtTimestamp("2026.12.09 16:31:00", "auto")).toBe("2026-12-09T14:31:00.000Z");
  });

  it("is null when it is not a real time", () => {
    expect(parseMtTimestamp(undefined)).toBeNull();
    expect(parseMtTimestamp("soon")).toBeNull();
    expect(parseMtTimestamp("2026.13.09 10:00:00")).toBeNull();
  });
});

describe("rowToMtTrade", () => {
  it("reads open and close time, stop loss and take profit", () => {
    expect(trade(row)).toEqual({
      ticket: "1001",
      symbol: "NQ",
      side: "Short",
      size: 1,
      openedAt: "2026-09-09T13:31:00.000Z",
      closedAt: "2026-09-09T13:34:30.000Z",
      entry: 29415.59,
      exit: 29400,
      stopLoss: 29451.44,
      takeProfit: 29306.99,
      pnl: -42.49,
    });
  });

  it("treats a 0 stop loss or take profit as none", () => {
    const cells = [...row];
    cells[6] = "0.00000";
    cells[7] = "0";
    expect(trade(cells)).toMatchObject({ stopLoss: null, takeProfit: null });
  });

  it("converts both times with the chosen offset", () => {
    expect(trade(row, 2)).toMatchObject({
      openedAt: "2026-09-09T14:31:00.000Z",
      closedAt: "2026-09-09T14:34:30.000Z",
    });
  });

  it("has no close time when the report has only one Time column", () => {
    const roles = classifyMtHeaders([
      "Ticket",
      "Time",
      "Type",
      "Size",
      "Symbol",
      "Price",
      "Profit",
    ]);
    const result = rowToMtTrade(
      ["7", "2026.09.09 16:31", "buy", "0.5", "XAUUSD", "2300", "12"],
      roles,
    );
    expect(result).toMatchObject({ trade: { closedAt: null, exit: null } });
  });

  it("skips balance rows and reports unreadable trades", () => {
    const roles = classifyMtHeaders(MT4_HEADERS);
    expect(
      rowToMtTrade(["1002", ...row.slice(1, 2), "balance", ...row.slice(3)], roles),
    ).toBeNull();
    const bad = [...row];
    bad[1] = "not a time";
    expect(rowToMtTrade(bad, roles)).toEqual({ ticket: "1001", reason: "Open time can't be read" });
  });
});

describe("small helpers", () => {
  it("reads MT numbers", () => {
    expect(parseMtNumber("1 234.50")).toBe(1234.5);
    expect(parseMtNumber("(12.5)")).toBe(-12.5);
    expect(parseMtNumber("")).toBeNull();
  });

  it("drops broker suffixes and maps aliases", () => {
    expect(normalizeMtSymbol("nas100.x")).toBe("NQ");
    expect(normalizeMtSymbol("EURUSD_ecn")).toBe("EURUSD");
  });

  it("does not take S / L or T / P for a price column", () => {
    expect(classifyMtHeaders(MT4_HEADERS)).toMatchObject({
      price: [5, 9],
      sl: [6],
      tp: [7],
      time: [1, 8],
    });
  });
});
