import { readFileSync } from 'node:fs'
import type { jsPDF } from 'jspdf'
import { describe, expect, it } from 'vitest'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { type CompanySnapshot, DEFAULT_PRINT, type PrintPreferences } from '@/domain/company'
import { buildDescription, specificationLines } from '@/domain/description'
import { emptySpecifications, newGroup, newRow } from '@/domain/factory'
import { pdfFileName } from '@/pdf/fileName'
import { buildCalibrationPdf, buildQuotationPdf, type QuotationDocumentInput } from '@/pdf/quotationDocument'
import { sampleQuotation } from './fixtures/quotation'

const font = (name: string) => readFileSync(`src/pdf/fonts/NotoSans-${name}.ttf`).toString('base64')
const fonts = { regular: font('Regular'), bold: font('Bold') }
const mm = (value: number) => (value * 72) / 25.4
const buildQuotationDocument = (input: QuotationDocumentInput) => buildQuotationPdf(input, fonts).doc

const company: CompanySnapshot = {
  company_name: 'Sabari Aluminium', address: 'No. 9-B, Aslathamman Koil Street, Chennai – 37.', phone_primary: '98402 20811',
  phone_secondary: '98400 84099', email: '', gstin: '', signatory_name: '', logo_path: null, artwork_path: null,
  letterhead_path: null, signature_path: null, branding_layout: {},
}
const input = (change: Partial<QuotationDocumentInput> = {}): QuotationDocumentInput => ({
  number: 'SA-2026-0001', revision: 0, isDraft: false, content: { ...sampleQuotation(), company }, images: {}, mode: 'plain',
  print: DEFAULT_PRINT, ...change,
})

interface Word { text: string; x: number; right: number; top: number }
/** Text on each page with its position in points from the top left. */
async function read(document: jsPDF): Promise<{ text: string; words: Word[] }[]> {
  const data = new Uint8Array(document.output('arraybuffer'))
  const pdf = await getDocument({ data, verbosity: 0 }).promise
  return Promise.all(
    Array.from({ length: pdf.numPages }, async (_, index) => {
      const page = await pdf.getPage(index + 1)
      const { items } = await page.getTextContent()
      const words = items.flatMap((item) =>
        'str' in item && item.str.trim()
          ? [{ text: item.str, x: item.transform[4] as number, right: (item.transform[4] as number) + item.width, top: 841.89 - (item.transform[5] as number) }]
          : [],
      )
      return { text: words.map((word) => word.text).join(' ').replace(/\s+/g, ' '), words }
    }),
  )
}
function long(rows: number) {
  const content = sampleQuotation()
  content.groups[0]!.rows = Array.from({ length: rows }, (_, index) =>
    newRow({ widthFt: '9', heightFt: '6', quantity: '2', rate: '370', location: `Room ${index + 1}` }))
  return { ...content, company }
}

describe('quotation PDF', () => {
  it('prints the sample on one page with real text', async () => {
    const pages = await read(buildQuotationDocument(input()))
    expect(pages).toHaveLength(1)
    for (const text of ['Sabari Aluminium', 'QUOTATION', 'SA-2026-0001', '20/12/2026', 'Brigade Xanadu Bonito', 'Logo placeholder',
      'Aluminium powder-coated white colour finish using:', 'Wheel, guide, lock, handle, rubber, clip', '9′-0″ × 6′-0″', '108', '₹370',
      '₹39,960', 'Grand total', '₹39,960.00', 'Rupees Thirty-Nine Thousand Nine Hundred and Sixty Only', 'Yours faithfully,',
      'For Sabari Aluminium', 'Authorised Signatory']) {
      expect(pages[0]!.text).toContain(text)
    }
    for (const text of ['Discount', 'GST', 'Subtotal', 'Terms', 'DRAFT', 'undefined', 'NaN']) expect(pages[0]!.text).not.toContain(text)
  })

  it('repeats table headings, never splits a row and keeps the total with the signature', async () => {
    for (const rows of [10, 11, 12, 13, 14, 15, 16, 25, 60]) {
      const pages = await read(buildQuotationDocument(input({ content: long(rows) })))
      const seen: string[] = []
      for (const page of pages) {
        const rooms = page.text.match(/Room \d+/g) ?? []
        seen.push(...rooms)
        if (rooms.length) expect(page.text).toContain('Size Nos. Sq.ft Rate Amount')
        // Each room appears with its own size on the same page.
        expect((page.text.match(/9′-0″ × 6′-0″/g) ?? []).length).toBe(rooms.length)
      }
      expect(seen).toEqual(Array.from({ length: rows }, (_, index) => `Room ${index + 1}`))
      const last = pages.at(-1)!.text
      expect(last).toContain('Grand total')
      expect(last).toContain('Authorised Signatory')
      if (pages.length > 1) expect(last).toContain(`Page ${pages.length} of ${pages.length}`)
    }
  })

  const print: PrintPreferences = {
    ...DEFAULT_PRINT,
    first: { top: 60, right: 20, bottom: 30, left: 25 },
    next: { top: 18, right: 12, bottom: 14, left: 12 },
  }
  it.each(['letterhead_first', 'letterhead_all'] as const)('keeps text inside the margins: %s', async (mode) => {
    const pages = await read(buildQuotationDocument(input({ mode, print, content: long(70) })))
    expect(pages.length).toBeGreaterThan(2)
    expect(pages[0]!.text).not.toContain('Cell:')
    pages.forEach((page, index) => {
      const margins = index === 0 || mode === 'letterhead_all' ? print.first : print.next
      const body = page.words.filter((word) => !(mode === 'letterhead_first' && index > 0 && /^Page \d|^Quotation SA/.test(word.text)))
      expect(Math.min(...body.map((word) => word.top)), `top of page ${index + 1}`).toBeGreaterThan(mm(margins.top))
      expect(Math.max(...body.map((word) => word.top)), `bottom of page ${index + 1}`).toBeLessThan(mm(297 - margins.bottom))
      expect(Math.min(...body.map((word) => word.x)), `left of page ${index + 1}`).toBeGreaterThanOrEqual(mm(margins.left) - 0.5)
      expect(Math.max(...body.map((word) => word.right)), `right of page ${index + 1}`).toBeLessThanOrEqual(mm(210 - margins.right) + 0.5)
    })
    // Later plain pages start higher than the letterhead page.
    const top = (page: number) => Math.min(...pages[page]!.words.filter((word) => word.text === 'Size').map((word) => word.top))
    if (mode === 'letterhead_first') expect(top(1)).toBeLessThan(mm(30))
    else expect(top(1)).toBeGreaterThan(mm(60))
  })

  it('shows charges, discount, tax, terms, rounding and other pricing methods', async () => {
    const content = { ...sampleQuotation(), company }
    content.roundingInches = '3'
    content.groups[0]!.rows[0]!.widthIn = '1'
    content.groups.push(
      newGroup({ productName: 'Handles', pricingMethod: 'piece', rows: [newRow({ quantity: '5', rate: '500' })] }),
      newGroup({ productName: 'Beading', pricingMethod: 'rft', rows: [newRow({ lengthFt: '10', quantity: '2', rate: '150' })] }),
      newGroup({ productName: 'Fitting', pricingMethod: 'fixed', descriptionEdited: true, description: 'Typed text\n- a dash line', rows: [newRow({ fixedAmount: '5000' })] }),
    )
    content.charges = [{ id: 'c', name: 'Installation charges', amount: '1000', taxable: true }]
    content.discount = { type: 'percent', value: '10' }
    content.gst = { mode: 'cgst_sgst', rate: '18' }
    content.terms = ['Measured sizes are final.']
    const text = (await read(buildQuotationDocument(input({ content, isDraft: true, revision: 2 })))).map((page) => page.text).join(' ')
    for (const expected of ['Rev. 2', '9′-1″ × 6′-0″', 'Billed as 9′-3″ × 6′-0″', 'R.ft', '10′-0″', 'Typed text', 'a dash line',
      'Installation charges', 'Discount (10%)', 'Taxable value', 'CGST (9%)', 'SGST (9%)', 'Terms and conditions', 'Measured sizes are final.', 'DRAFT']) {
      expect(text).toContain(expected)
    }
  })

  it('handles a very long description and very long terms', async () => {
    const content = { ...sampleQuotation(), company }
    content.groups[0]!.descriptionEdited = true
    content.groups[0]!.description = Array.from({ length: 90 }, (_, index) => `Line ${index + 1} of the description.`).join('\n')
    content.terms = Array.from({ length: 50 }, (_, index) => `Condition ${index + 1}: ${'words '.repeat(20)}`)
    const text = (await read(buildQuotationDocument(input({ content })))).map((page) => page.text).join(' ')
    for (const expected of ['Line 1 of', 'Line 90 of', 'Condition 1:', 'Condition 50:', 'Authorised Signatory']) expect(text).toContain(expected)
  })

  it('replaces symbols the font lacks and reports the rest', async () => {
    const content = { ...sampleQuotation(), company }
    content.terms = ['5≤6 mm, A→B', 'Advance 50%\vBalance on delivery', 'Good 👍 வணக்கம்']
    const built = buildQuotationPdf(input({ content }), fonts)
    const text = (await read(built.doc)).map((page) => page.text).join(' ')
    for (const expected of ['5<=6 mm, A->B', 'Advance 50%', 'Balance on delivery', 'Good ?']) expect(text).toContain(expected)
    expect(built.missing).toEqual(expect.arrayContaining(['👍', 'வ']))
    expect(buildQuotationPdf(input(), fonts).missing).toEqual([])
  })

  it.each([[1, 45], [3, 45], [5, 50], [9, 40]])('keeps totals whole when terms are long: %i rows, %i terms', async (rows, count) => {
    const content = long(rows)
    content.gst = { mode: 'cgst_sgst', rate: '18' }
    content.terms = Array.from({ length: count }, (_, index) => `Condition ${index + 1}.`)
    const pages = await read(buildQuotationDocument(input({ content })))
    const pageOf = (text: string) => pages.findIndex((page) => page.text.includes(text))
    expect(pageOf('Subtotal')).toBe(pageOf('Amount in words'))
    expect(pageOf('Terms and conditions')).toBe(pageOf('Condition 1.'))
    expect(pageOf(`Condition ${count}.`)).toBe(pageOf('Authorised Signatory'))
  })

  it('builds the calibration page', async () => {
    const pages = await read(buildCalibrationPdf(DEFAULT_PRINT.first, fonts))
    expect(pages).toHaveLength(1)
    expect(pages[0]!.text).toContain('Printer alignment test')
  })
})

describe('custom specifications', () => {
  it('keep their own capitals', () => {
    const specs = { ...emptySpecifications(), finish: 'PVDF coating', colour: 'RAL 9016', accessories: ['EPDM rubber', 'Lock'] }
    expect(buildDescription(specs)).toBe('Aluminium PVDF coating RAL 9016 colour finish using EPDM rubber and lock.')
    expect(specificationLines({ ...emptySpecifications(), sections: ['uPVC frame'] })).toEqual(['uPVC frame'])
  })
})

describe('file names', () => {
  it('uses the number and customer, without unsafe characters', () => {
    expect(pdfFileName('SA-2026-0001', 'Brigade Xanadu')).toBe('SA-2026-0001_Brigade-Xanadu.pdf')
    expect(pdfFileName('SA-2026-0001', '../M/s. A & B: "Co"?', 1)).toBe('SA-2026-0001_M-s-A-B-Co_Rev-1.pdf')
    expect(pdfFileName('SA-2026-0001', '')).toBe('SA-2026-0001.pdf')
  })
})
