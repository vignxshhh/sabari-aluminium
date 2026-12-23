/** SA-2026-0001_Brigade-Xanadu-Bonito.pdf */
export function pdfFileName(number: string, customer: string, revision = 0): string {
  const safe = (text: string) =>
    text
      .normalize('NFC')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
  const name = safe(customer).slice(0, 60).replace(/-+$/, '')
  return `${[safe(number), name, revision ? `Rev-${revision}` : ''].filter(Boolean).join('_')}.pdf`
}
