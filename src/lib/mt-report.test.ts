import { describe, expect, it } from "vitest";
import { parseMtReport } from "@/lib/mt-report";

const csv = [
  "Ticket,Open Time,Type,Size,Item,Price,S / L,T / P,Close Time,Price,Commission,Taxes,Swap,Profit",
  '1001,2026.09.09 16:31:00,sell,1.00,NAS100.X,"29,415.59",29451.44,29306.99,2026.09.09 16:34:30,29400.00,-7.00,0.00,0.00,-35.49',
  "1002,2026.09.10 09:00:00,balance,,,,,,,,,,,1000.00",
  "1003,2026.09.10 10:00:00,buy,0.50,XAUUSD,2300.10,0.00,0.00,2026.09.10 10:20:00,2305.10,0.00,0.00,0.00,25.00",
  "1001,2026.09.09 16:31:00,sell,1.00,NAS100.X,29415.59,29451.44,29306.99,2026.09.09 16:34:30,29400.00,-7.00,0.00,0.00,-35.49",
].join("\n");

// MT5 "Save as Report": Positions and Deals share one table; data rows carry a hidden spacer cell.
const html = `<html><body><table>
<tr><th colspan="14"><div><b>Positions</b></div></th></tr>
<tr><th>Time</th><th>Position</th><th>Symbol</th><th>Type</th><th>Volume</th><th>Price</th><th>S / L</th><th>T / P</th><th>Time</th><th>Price</th><th>Commission</th><th>Swap</th><th>Profit</th></tr>
<tr><td>2026.09.09 16:31:00</td><td>2001</td><td>NAS100</td><td>sell</td><td class="hidden"></td><td>1.00</td><td>29 415.59</td><td>29 451.44</td><td>29 306.99</td><td>2026.09.09 16:34:30</td><td>29 400.00</td><td>-7.00</td><td>0.00</td><td>-35.49</td></tr>
<tr><th colspan="14"><div><b>Deals</b></div></th></tr>
<tr><th>Time</th><th>Deal</th><th>Symbol</th><th>Type</th><th>Direction</th><th>Volume</th><th>Price</th><th>Order</th><th>Commission</th><th>Swap</th><th>Profit</th></tr>
<tr><td>2026.09.09 16:31:00</td><td>9001</td><td>NAS100</td><td>sell</td><td>in</td><td>1.00</td><td>29415.59</td><td>1</td><td>-3.5</td><td>0</td><td>0</td></tr>
</table></body></html>`;

describe("parseMtReport", () => {
  it("reads a CSV: converts the broker time, takes stop/target and close time, skips balance rows and repeats", () => {
    const { trades, problems } = parseMtReport("history.csv", csv);
    expect(problems).toEqual([]);
    expect(trades.map((t) => t.ticket)).toEqual(["1001", "1003"]);
    expect(trades[0]).toMatchObject({
      symbol: "NQ",
      side: "Short",
      entry: 29415.59,
      stopLoss: 29451.44,
      takeProfit: 29306.99,
      pnl: -42.49,
      openedAt: new Date("2026-09-09T21:31:00+08:00").toISOString(),
      closedAt: new Date("2026-09-09T21:34:30+08:00").toISOString(),
    });
    expect(trades[1]).toMatchObject({ stopLoss: null, takeProfit: null });
  });

  it("reads the MT5 Positions section only, whatever the hidden cells do", () => {
    const { trades } = parseMtReport("ReportHistory.html", html);
    expect(trades).toHaveLength(1);
    expect(trades[0]).toMatchObject({
      ticket: "2001",
      symbol: "NQ",
      entry: 29415.59,
      exit: 29400,
      stopLoss: 29451.44,
      takeProfit: 29306.99,
      pnl: -42.49,
      openedAt: "2026-09-09T13:31:00.000Z",
      closedAt: "2026-09-09T13:34:30.000Z",
    });
  });

  it("reads the times with the broker offset it is given", () => {
    const [t] = parseMtReport("history.csv", csv, 2).trades;
    expect(t?.openedAt).toBe("2026-09-09T14:31:00.000Z");
  });

  it("gives nothing for a file that is not a report", () => {
    expect(parseMtReport("notes.csv", "hello\nworld")).toEqual({ trades: [], problems: [] });
  });
});
