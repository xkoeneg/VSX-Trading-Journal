/** One cell of a CSV row. `null` is an empty cell; numbers are written as-is. */
export type CsvCell = string | number | null;

/** A text cell starting with one of these is read as a formula by Excel/Sheets. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cellText(cell: CsvCell): string {
  if (cell === null) return "";
  if (typeof cell === "number") return Number.isFinite(cell) ? String(cell) : "";
  // Text typed by the user (symbol, notes…) must never run as a spreadsheet formula.
  const safe = FORMULA_START.test(cell) ? `'${cell}` : cell;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows → CSV text (comma separated, CRLF line ends, quoted where needed). */
export const toCsv = (rows: CsvCell[][]): string =>
  rows.map((row) => row.map(cellText).join(",")).join("\r\n") + "\r\n";

/**
 * Delimited text → rows of trimmed cells. Handles "quoted, fields", doubled quotes ("")
 * and line breaks inside quotes. Blank lines are dropped.
 */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const src = text.charAt(0) === "\uFEFF" ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src.charAt(i);
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src.charAt(i + 1) === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) endCell();
    else if (ch === "\n") endRow();
    else if (ch === "\r") {
      if (src.charAt(i + 1) === "\n") i++;
      endRow();
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) endRow();

  return rows.filter((r) => r.some((c) => c !== ""));
}
