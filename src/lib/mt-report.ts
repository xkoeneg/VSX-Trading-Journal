import { DEFAULT_BROKER_OFFSET, type BrokerOffset } from "@/lib/broker-time";
import { parseDelimited } from "@/lib/csv";
import {
  classifyMtHeaders,
  isMtTicketHeader,
  rowToMtTrade,
  type MtProblem,
  type MtRoles,
  type MtTrade,
} from "@/lib/mt-fields";

export interface MtParseResult {
  trades: MtTrade[];
  problems: MtProblem[];
}

const EMPTY: MtParseResult = { trades: [], problems: [] };

/** A report row. `skip` rows belong to a section we don't read (orders, deals, open trades…). */
interface MtRow {
  cells: string[];
  skip: boolean;
}

/** Walks the rows: finds each header row, then reads the data rows under it. */
function scan(rows: MtRow[], offset: BrokerOffset): MtParseResult {
  const trades: MtTrade[] = [];
  const problems: MtProblem[] = [];
  const seen = new Set<string>();
  let roles: MtRoles | null = null;

  for (const { cells, skip } of rows) {
    if (skip) {
      roles = null;
      continue;
    }
    // Some exports repeat the header per section, so re-detect it every time it shows up.
    if (cells.some(isMtTicketHeader)) {
      roles = classifyMtHeaders(cells);
      continue;
    }
    if (roles === null) continue;
    const result = rowToMtTrade(cells, roles, offset);
    if (result === null) continue;
    const ticket = "trade" in result ? result.trade.ticket : result.ticket;
    if (seen.has(ticket)) continue;
    seen.add(ticket);
    if ("trade" in result) trades.push(result.trade);
    else problems.push(result);
  }
  return { trades, problems };
}

function csvRows(text: string): MtRow[] {
  // The delimiter is whichever one splits a real "Ticket" header cell out of the file.
  for (const delimiter of ["\t", ",", ";"]) {
    const rows = parseDelimited(text, delimiter);
    if (rows.some((cells) => cells.some(isMtTicketHeader))) {
      return rows.map((cells) => ({ cells, skip: false }));
    }
  }
  return [];
}

const SECTION_TITLE =
  /^(positions|closed transactions?|orders|deals|results|open trades|working orders|summary|details)$/;
const READ_SECTION = /^(positions|closed transactions?)$/;

/**
 * MT5 "Save as Report" puts Positions, Orders and Deals in ONE table, each announced by a lone
 * title cell; MT4 statements do the same with "Closed Transactions:" / "Open Trades:". Only the
 * Positions / Closed Transactions rows are whole trades (entry AND exit): the others would
 * duplicate or corrupt them.
 */
function htmlRows(text: string): MtRow[] {
  const doc = new DOMParser().parseFromString(text, "text/html");
  const rows: MtRow[] = [];
  let skip = false;

  for (const tr of Array.from(doc.querySelectorAll("tr"))) {
    // MT5 adds class="hidden" spacer cells to data rows that its header row doesn't have:
    // keeping them would shift every later column by one.
    const cells = Array.from(tr.querySelectorAll("td, th"))
      .filter((c) => !/(^|\s)hidden(\s|$)/.test(c.getAttribute("class") ?? ""))
      .map((c) => (c.textContent ?? "").trim());
    const filled = cells.filter((c) => c !== "");
    if (filled.length === 0) continue;

    const title = filled.length === 1 ? (filled[0] ?? "").replace(/:$/, "").toLowerCase() : "";
    if (SECTION_TITLE.test(title)) {
      skip = !READ_SECTION.test(title);
      continue;
    }
    rows.push({ cells, skip });
  }
  return rows;
}

/**
 * Reads trades from the text of an MT4/MT5 report (CSV, TSV or HTML). Never throws. `offset` is the
 * broker server's clock, so the times come out as real moments (see `lib/broker-time`).
 */
export function parseMtReport(
  fileName: string,
  text: string,
  offset: BrokerOffset = DEFAULT_BROKER_OFFSET,
): MtParseResult {
  try {
    const name = fileName.toLowerCase();
    const html =
      /\.html?$/.test(name) ||
      (!/\.(csv|tsv|txt)$/.test(name) && /<html|<table/i.test(text.slice(0, 2000)));
    return scan(html ? htmlRows(text) : csvRows(text), offset);
  } catch {
    return EMPTY;
  }
}

/**
 * MT5 saves HTML reports as UTF-16 (with a BOM) more often than UTF-8, and `File.text()` always
 * decodes UTF-8, which turns those into garbage. Sniff the encoding (BOM, else lots of 0x00 bytes).
 */
export async function readMtReportText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(buffer);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(buffer);
  const sample = bytes.subarray(0, 1000);
  const nulls = sample.filter((b) => b === 0).length;
  if (sample.length > 0 && nulls > sample.length * 0.3) {
    return new TextDecoder("utf-16le").decode(buffer);
  }
  return new TextDecoder("utf-8").decode(buffer);
}
