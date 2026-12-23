type Cell = string | number | null | undefined

function cell(value: Cell): string {
  let text = value === null || value === undefined ? '' : String(value)
  // Spreadsheets run text starting with these as a formula, so mark it as plain text.
  if (typeof value === 'string' && /^\s*[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export const toCsv = (rows: Cell[][]) => rows.map((row) => row.map(cell).join(',')).join('\r\n')

/** The mark at the start makes Excel read ₹ and other symbols correctly. */
export const csvBlob = (rows: Cell[][]) => new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' })
