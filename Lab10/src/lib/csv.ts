/** RFC 4180 CSV with CRLF line endings. Cells containing , " or newlines are quoted. */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string | number | null>>): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = cell === null ? "" : String(cell);
          const safe = /^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s; // neutralise spreadsheet formulas
          return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
        })
        .join(","),
    )
    .join("\r\n");
}
