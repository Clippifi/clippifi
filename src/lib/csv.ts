// CSV for exports people open in a spreadsheet (admin waitlist, brand Analytics).

/** One CSV cell. Cells a spreadsheet would run as a formula (= + - @ tab CR) get a leading '. */
export function csvCell(value: string | number | null | undefined): string {
  let v = value === null || value === undefined ? "" : String(value);
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function csvRow(cells: (string | number | null | undefined)[]): string {
  return cells.map(csvCell).join(",");
}

/** Whole file: CRLF line ends (what spreadsheets expect) and a final line end. */
export function csvFile(rows: string[]): string {
  return rows.join("\r\n") + "\r\n";
}
