/**
 * The quotation PDF, used for preview, download, print and sharing. The layout is a typed
 * version of the handwritten quotation; see docs/08-pdf-and-printing.md.
 */
import { GState, type jsPDF } from 'jspdf'
import { amountInWords } from '@/domain/amountInWords'
import { calculateQuotation, type QuotationResult, type RowResult } from '@/domain/calculations'
import {
  type BrandImage,
  type BrandingLayout,
  brandingLayout,
  type CompanySnapshot,
  type Margins,
  type PrintMode,
  type PrintPreferences,
} from '@/domain/company'
import { formatINR, formatINRShort, formatNumber } from '@/domain/currency'
import { describeSpecifications, specificationLines } from '@/domain/description'
import { formatFeetInches, toInches } from '@/domain/measurements'
import { totalLines } from '@/domain/totals'
import type { PricingMethod, QuotationContent, QuotationGroup, QuotationRow } from '@/domain/types'
import { formatDate } from '@/lib/dates'
import { type Block, chain, createPdf, flow, type Fonts, GREY, NAVY, PAGE, space, type TextOptions, together, Writer } from './flow'

/** Images as data URLs. */
export type BrandImages = Partial<Record<BrandImage, string>>

export interface QuotationDocumentInput {
  number: string
  revision: number
  isDraft: boolean
  content: QuotationContent & { company: CompanySnapshot }
  images: BrandImages
  mode: PrintMode
  print: PrintPreferences
  /** Shades the area kept free for the printed letterhead. On screen only. */
  showReserved?: boolean
}

export interface PdfResult {
  doc: jsPDF
  /** Characters that could not be printed. */
  missing: string[]
}

/** The line that page numbers and the repeated quotation number take when printed inside the margins. */
const LINE_SPACE = 5
/** A plain margin at least this tall has room for that line. */
const ROOMY_MARGIN = 10

/** Where text may go on a page, and where the small lines at its top and bottom are drawn. */
interface PageArea {
  outer: Margins
  content: Margins
  topLine: number
  bottomLine: number
}

/** On letterhead nothing may be printed in the margins, so the small lines move inside them. */
function pageArea(outer: Margins, isLetterhead: boolean, hasTopLine: boolean, hasBottomLine: boolean): PageArea {
  const topInside = hasTopLine && (isLetterhead || outer.top < ROOMY_MARGIN)
  const bottomInside = hasBottomLine && (isLetterhead || outer.bottom < ROOMY_MARGIN)
  return {
    outer,
    content: { ...outer, top: outer.top + (topInside ? LINE_SPACE : 0), bottom: outer.bottom + (bottomInside ? LINE_SPACE : 0) },
    topLine: topInside ? outer.top : outer.top - 6,
    bottomLine: PAGE.height - outer.bottom + (bottomInside ? -LINE_SPACE + 1 : 3),
  }
}

export function buildQuotationPdf(input: QuotationDocumentInput, fonts: Fonts): PdfResult {
  const { content, mode, print, images } = input
  const { company } = content
  const result = calculateQuotation(content)
  const title = `${input.number}${input.revision ? ` Rev. ${input.revision}` : ''}`
  const doc = createPdf(fonts, `Quotation ${title}`, company.company_name)
  const writer = new Writer(doc, print.fontSize)
  const layout = brandingLayout(company.branding_layout)

  const letterhead = mode === 'plain' ? images.letterhead : undefined
  const letterheadSize = letterhead ? writer.imageSize(letterhead, layout.letterhead.width, PAGE.height) : undefined
  // A letterhead image may be the whole page or only a strip along the top.
  const stripHeight = letterheadSize && letterheadSize.height < PAGE.height / 2 ? layout.letterhead.y + letterheadSize.height : 0
  const firstMargins = letterhead
    ? { ...print.first, top: Math.max(print.headerHeight, stripHeight) + 4 }
    : mode === 'plain'
      ? print.next
      : print.first
  const everyPage = mode === 'letterhead_all'
  const first = pageArea(firstMargins, Boolean(letterhead) || mode !== 'plain', false, print.showPageNumbers)
  const next = pageArea(everyPage ? print.first : print.next, everyPage, print.showNumber, print.showPageNumbers)
  // One width throughout, so columns line up from page to page.
  const width = PAGE.width - Math.max(first.outer.left + first.outer.right, next.outer.left + next.outer.right)

  const totalBlocks = totals(writer, content, result, print, width)
  const termBlocks = terms(writer, content.terms, width)
  const signing = closing(writer, company, print, images.signature, layout, width)
  const ending = [...totalBlocks, ...termBlocks, signing]
  const fits = ending.reduce((total, block) => total + block.height, 0) <= PAGE.height - next.content.top - next.content.bottom
  const blocks: Block[] = [
    ...(mode === 'plain' && !letterhead ? [companyHeader(writer, company, images, layout, width)] : []),
    ...opening(writer, content, title, print, width),
    ...content.groups.flatMap((group, index) =>
      productGroup(writer, group, result.groups[index]!.rows, {
        number: content.groups.length > 1 ? index + 1 : null,
        subtotal: formatINR(result.groups[index]!.subtotal),
        width,
      }),
    ),
    // The total, terms and signature share a page if they can. Otherwise the totals stay whole,
    // the terms heading stays with the first term, and the signature with the last lines.
    ...(fits
      ? chain(ending)
      : [...chain(totalBlocks), ...chain(termBlocks.slice(0, 3)), ...termBlocks.slice(3, -2), ...chain([...termBlocks.slice(3).slice(-2), signing])]),
  ]

  flow(doc, blocks, {
    margins: { first: first.content, next: next.content },
    onPageStart: (page) => {
      if (letterhead && letterheadSize && page === 1) writer.image(letterhead, layout.letterhead.x, layout.letterhead.y, letterheadSize)
      if (input.showReserved && mode !== 'plain' && (page === 1 || everyPage)) {
        doc.setFillColor('#eef2f7')
        doc.rect(0, 0, PAGE.width, print.first.top, 'F')
        writer.line('Kept free for your printed letterhead (this shading is not printed)', 0, print.first.top / 2 - 2, PAGE.width, { size: 9, color: GREY, align: 'center' })
      }
    },
  })
  finishPages(writer, input, title, first, next)
  return { doc, missing: [...writer.missing] }
}

/** Adds page numbers and the draft mark once the number of pages is known. */
function finishPages(writer: Writer, { isDraft, print }: QuotationDocumentInput, title: string, first: PageArea, next: PageArea) {
  const { doc } = writer
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    const small: TextOptions = { size: 8, color: GREY }
    const { outer, topLine, bottomLine } = page === 1 ? first : next
    const inner = PAGE.width - outer.left - outer.right
    if (page > 1 && print.showNumber) writer.line(`Quotation ${title}`, outer.left, topLine, inner, { ...small, align: 'right' })
    if (pages > 1 && print.showPageNumbers) writer.line(`Page ${page} of ${pages}`, outer.left, bottomLine, inner, { ...small, align: 'center' })
    if (isDraft) {
      doc.saveGraphicsState()
      doc.setGState(new GState({ opacity: 0.13 }))
      doc.setFont('Noto', 'bold')
      doc.setFontSize(110)
      doc.setTextColor('#666666')
      doc.text('DRAFT', PAGE.width / 2 + 14, PAGE.height / 2 + 50, { angle: 50, align: 'center' })
      doc.restoreGraphicsState()
    }
  }
}

function companyHeader(writer: Writer, company: CompanySnapshot, images: BrandImages, layout: BrandingLayout, width: number): Block {
  const { doc } = writer
  const nameHeight = 21
  const phones = [company.phone_primary, company.phone_secondary].filter(Boolean).join(', ')
  const address = [company.address.replace(/\s+/g, ' ').trim(), phones && `Cell: ${phones}`].filter(Boolean).join(' ')
  const extra = [company.email && `Email: ${company.email}`, company.gstin && `GSTIN: ${company.gstin}`].filter(Boolean).join('    ')
  const style: TextOptions = { size: 8.5, bold: true, color: NAVY, align: 'center' }
  const lines = [address, extra].filter(Boolean).flatMap((text) => writer.wrap(text, width, style))
  // The name shrinks if needed so that it never runs into the pictures.
  const logo = images.logo ? writer.imageSize(images.logo, layout.logo.width, nameHeight - 1) : { width: 25, height: 17 }
  const artwork = images.artwork ? writer.imageSize(images.artwork, layout.artwork.width, nameHeight - 1) : { width: 0, height: 0 }
  const side = Math.max(logo.width, artwork.width) + 3
  const nameWidth = writer.width(company.company_name, { size: 26, bold: true })
  const nameSize = Math.max(7, Math.min(26, (26 * (width - side * 2)) / nameWidth))

  return {
    height: nameHeight + 2 + lines.length * writer.lineHeight(8.5) + 5,
    draw: (x, y) => {
      // Pictures can be moved and resized in Settings without pushing the text around.
      if (images.logo) writer.image(images.logo, x + layout.logo.x, y + layout.logo.y, logo)
      else {
        doc.setLineDashPattern([1, 1], 0)
        doc.setDrawColor(GREY)
        doc.setLineWidth(0.2)
        doc.rect(x, y, logo.width, logo.height)
        doc.setLineDashPattern([], 0)
        writer.line('Logo placeholder', x, y + 7, logo.width, { size: 7, color: GREY, align: 'center' })
      }
      if (images.artwork) {
        writer.image(images.artwork, x + width - artwork.width + layout.artwork.x, y + layout.artwork.y, artwork)
      }
      writer.line(company.company_name, x, y + 4, width, { size: nameSize, bold: true, color: NAVY, align: 'center' })
      writer.rule(x, y + nameHeight, width, NAVY, 0.5)
      lines.forEach((line, index) => writer.line(line, x, y + nameHeight + 1.5 + index * writer.lineHeight(8.5), width, style))
    },
  }
}

function opening(writer: Writer, content: QuotationContent, title: string, print: PrintPreferences, width: number): Block[] {
  const { customer } = content
  const facts = (
    [
      print.showNumber && ['Quotation No.', title],
      ['Date', formatDate(content.quotationDate)],
      content.validUntil && ['Valid until', formatDate(content.validUntil)],
      content.referenceNumber && ['Reference', content.referenceNumber],
    ] as (false | '' | [string, string])[]
  ).filter((fact) => !!fact)
  const factsWidth = 68
  const labelWidth = 27
  const right = facts.flatMap(([label, value]) =>
    writer.wrap(value, factsWidth - labelWidth, { bold: true }).map((line, index): Block => ({
      height: writer.lineHeight(),
      draw: (x, y) => {
        if (index === 0) writer.line(label, x, y, labelWidth, { color: GREY })
        writer.line(line, x + labelWidth, y, factsWidth - labelWidth, { bold: true, align: 'right' })
      },
    })),
  )
  const left = [
    { text: 'To' },
    { text: customer.name, bold: true },
    { text: customer.companyName },
    { text: customer.billingAddress },
    { text: [customer.city, customer.pincode].filter(Boolean).join(' – ') },
    { text: customer.phone && `Mobile: ${customer.phone}` },
    { text: customer.gstin && `GSTIN: ${customer.gstin.toUpperCase()}` },
  ].flatMap(({ text, bold }) => (text.trim() ? writer.paragraph(text.trim(), width - factsWidth - 6, { bold }) : []))
  const leftColumn = together(left)
  const rightColumn = together(right)
  const optional = (label: string, text: string) => (text.trim() ? [space(1.5), ...writer.paragraph(`${label}: ${text.trim()}`, width)] : [])
  return [
    ...writer.paragraph('QUOTATION', width, { size: 14, bold: true, color: NAVY, align: 'center' }),
    space(2),
    {
      height: Math.max(leftColumn.height, rightColumn.height),
      draw: (x, y) => {
        leftColumn.draw(x, y)
        rightColumn.draw(x + width - factsWidth, y)
      },
    },
    ...optional('Site address', customer.siteSameAsBilling ? '' : customer.siteAddress),
    ...optional('Project', content.projectName),
  ]
}

/** Generated descriptions print as dashed lines; edited ones print exactly as typed. */
function describe(writer: Writer, group: QuotationGroup, width: number): Block[] {
  const dash = (text: string) => writer.paragraph(text, width, {}, 4, '–')
  if (!group.descriptionEdited) {
    const { lead } = describeSpecifications(group.specifications)
    const lines = specificationLines(group.specifications)
    return [...(lead ? writer.paragraph(lines.length ? `${lead} using:` : `${lead}.`, width) : []), ...lines.flatMap(dash)]
  }
  return group.description
    .split('\n')
    .map((text) => text.trim())
    .filter(Boolean)
    .flatMap((text) => (/^[-–•]\s*/.test(text) ? dash(text.replace(/^[-–•]\s*/, '')) : writer.paragraph(text, width)))
}

/** The first column takes the space the others leave. Widths are millimetres. */
const COLUMNS: Record<PricingMethod, { headings: string[]; widths: number[] }> = {
  sqft: { headings: ['Size', 'Nos.', 'Sq.ft', 'Rate', 'Amount'], widths: [16, 25, 25, 34] },
  rft: { headings: ['Length', 'Nos.', 'R.ft', 'Rate', 'Amount'], widths: [16, 25, 25, 34] },
  piece: { headings: ['Description', 'Nos.', 'Rate', 'Amount'], widths: [18, 28, 34] },
  fixed: { headings: ['Description', 'Amount'], widths: [36] },
}

/** The large text of the first column, small notes under it, and the remaining columns. */
interface RowText {
  main: string
  notes: string[]
  values: string[]
}

function rowText(group: QuotationGroup, row: QuotationRow, result: RowResult): RowText {
  const notes = [row.location, row.remarks].map((note) => note.trim()).filter(Boolean)
  const quantity = formatNumber(row.quantity || 0)
  const rate = formatINRShort(row.rate || 0)
  const amount = formatINRShort(result.amount)
  const billed = (size: string) => (result.rounded ? [`Billed as ${size}`] : [])
  switch (group.pricingMethod) {
    case 'sqft':
      return {
        main: `${formatFeetInches(toInches(row.widthFt, row.widthIn))} × ${formatFeetInches(toInches(row.heightFt, row.heightIn))}`,
        notes: [...billed(`${formatFeetInches(result.widthIn)} × ${formatFeetInches(result.heightIn)}`), ...notes],
        values: [quantity, formatNumber(result.totalArea), rate, amount],
      }
    case 'rft':
      return {
        main: formatFeetInches(toInches(row.lengthFt, row.lengthIn)),
        notes: [...billed(formatFeetInches(result.lengthIn)), ...notes],
        values: [quantity, formatNumber(result.totalLength), rate, amount],
      }
    case 'piece':
      return { main: notes[0] ?? group.productName, notes: notes.slice(1), values: [quantity, rate, amount] }
    case 'fixed':
      return { main: notes[0] ?? group.productName, notes: notes.slice(1), values: [amount] }
  }
}

function productGroup(
  writer: Writer,
  group: QuotationGroup,
  rows: RowResult[],
  { number, subtotal, width }: { number: number | null; subtotal: string; width: number },
): Block[] {
  const { doc } = writer
  const { headings, widths: normal } = COLUMNS[group.pricingMethod]
  // Wide margins leave less room, so the columns narrow to keep space for the first one.
  const widths = normal.map((value) => value * Math.min(1, width / 170))
  const pad = 1.8
  const first = width - widths.reduce((total, value) => total + value, 0)
  const small = writer.baseSize - 1.5

  const values = (texts: string[], x: number, y: number, options: TextOptions = {}) => {
    let at = x + first
    texts.forEach((text, index) => {
      const room = widths[index]! - pad * 2
      // Very large figures shrink slightly instead of touching the next column.
      const size = Math.min(writer.baseSize, (writer.baseSize * room) / Math.max(writer.width(text, options), 1))
      writer.line(text, at + pad, y, room, { ...options, size, align: 'right' })
      at += widths[index]!
    })
  }
  const header: Block = {
    height: writer.lineHeight() + 2.4,
    draw: (x, y) => {
      doc.setFillColor('#eef1f7')
      doc.rect(x, y, width, writer.lineHeight() + 2.4, 'F')
      writer.rule(x, y, width)
      writer.rule(x, y + writer.lineHeight() + 2.4, width)
      writer.line(headings[0]!, x + pad, y + 1.2, first, { bold: true })
      values(headings.slice(1), x, y + 1.2, { bold: true })
    },
  }
  const body = group.rows.map((row, index): Block => {
    const text = rowText(group, row, rows[index]!)
    const content = together([
      ...writer.paragraph(text.main, first - pad * 2),
      ...text.notes.flatMap((note) => writer.paragraph(note, first - pad * 2, { size: small, color: GREY })),
    ])
    const height = content.height + 2.2
    return {
      height,
      repeatHeader: header,
      draw: (x, y) => {
        content.draw(x + pad, y + 1.1)
        values(text.values, x, y + 1.1)
        writer.rule(x, y + height, width)
      },
    }
  })
  const heading = writer.paragraph(`${number ? `${number}. ` : ''}${group.productName}`, width, { size: writer.baseSize + 1.5, bold: true, color: NAVY, align: 'center' })
  const description = describe(writer, group, width)
  return [
    space(4),
    // A heading stays with the start of its description, and the description's end with the table.
    ...heading.map((block) => ({ ...block, keepWithNext: true })),
    ...description.map((block, index) => ({ ...block, keepWithNext: index < 2 || index >= description.length - 2 })),
    { ...space(1.5), keepWithNext: true },
    { ...header, keepWithNext: true },
    ...body,
    ...(number && rows.length > 1
      ? [space(1), ...writer.paragraph(`Product total: ${subtotal}`, width - pad, { bold: true, align: 'right' })]
      : []),
  ]
}

function totals(writer: Writer, content: QuotationContent, result: QuotationResult, print: PrintPreferences, width: number): Block[] {
  const lines = totalLines(content, result)
  const boxWidth = 88
  const big: TextOptions = { size: print.fontSize + 1.5, bold: true, color: NAVY }
  const row = (label: string, value: string, options: TextOptions = {}): Block => {
    const labels = writer.wrap(label, boxWidth - 42, options)
    const step = writer.lineHeight(options.size)
    return {
      height: labels.length * step + 0.6,
      draw: (x, y) => {
        const left = x + width - boxWidth
        labels.forEach((text, index) => writer.line(text, left, y + index * step, boxWidth, options))
        writer.line(value, left, y, boxWidth - 1.8, { ...options, align: 'right' })
      },
    }
  }
  const divider: Block = { height: 1.4, draw: (x, y) => writer.rule(x + width - boxWidth, y + 0.4, boxWidth, NAVY, 0.35) }
  return [
    space(4),
    // With nothing to add or subtract, a subtotal would only repeat the grand total.
    ...(lines.length > 1 ? lines.map(({ label, value }) => row(label, value)) : []),
    divider,
    row('Grand total', formatINR(result.grandTotal), big),
    divider,
    ...(print.showWords ? [space(1.5), ...writer.paragraph(`Amount in words: ${amountInWords(result.grandTotal)}`, width, { bold: true })] : []),
  ]
}

function terms(writer: Writer, list: string[], width: number): Block[] {
  const used = list.map((term) => term.trim()).filter(Boolean)
  if (!used.length) return []
  return [
    space(3),
    ...writer.paragraph('Terms and conditions', width, { bold: true }),
    ...used.flatMap((term, index) => writer.paragraph(term, width, {}, 6, `${index + 1}.`)),
  ]
}

function closing(writer: Writer, company: CompanySnapshot, print: PrintPreferences, signature: string | undefined, layout: BrandingLayout, width: number): Block {
  const box = 70
  const center: TextOptions = { align: 'center' }
  const signing: Block = {
    // Always the same height, so there is room to sign by hand.
    height: 17,
    draw: (x, y) => {
      if (!signature || !print.showSignature) return
      const { width: maxWidth, x: moveX, y: moveY } = layout.signature
      const size = writer.imageSize(signature, maxWidth, 15.5)
      writer.image(signature, x + (box - size.width) / 2 + moveX, y + 1 + moveY, size)
    },
  }
  const block = together([
    space(5),
    ...writer.paragraph('Yours faithfully,', box, center),
    ...writer.paragraph(`For ${company.company_name}`, box, { ...center, bold: true }),
    signing,
    ...(company.signatory_name ? writer.paragraph(company.signatory_name, box, { ...center, bold: true }) : []),
    ...writer.paragraph('Authorised Signatory', box, center),
  ])
  return { height: block.height, draw: (x, y) => block.draw(x + width - box, y) }
}

/** A page of rulers for checking printer alignment on real letterhead. */
export function buildCalibrationPdf(margins: Margins, fonts: Fonts): jsPDF {
  const doc = createPdf(fonts, 'Printer alignment test')
  const writer = new Writer(doc, 10)
  const { width, height } = PAGE
  const tick = (at: number) => (at % 10 === 0 ? 4 : at % 5 === 0 ? 2.5 : 1.5)
  doc.setDrawColor('#000000')
  doc.setLineWidth(0.12)
  for (let x = 10; x <= width - 10; x++) doc.line(x, 10, x, 10 + tick(x))
  for (let y = 10; y <= height - 10; y++) doc.line(10, y, 10 + tick(y), y)
  for (let x = 20; x < width - 10; x += 20) writer.line(String(x), x - 5, 14.2, 10, { size: 7, align: 'center' })
  // Keep the side numbers clear of the green outline.
  const labelX = margins.left > 12 && margins.left < 21 ? margins.left + 1 : 14.6
  for (let y = 20; y < height - 10; y += 20) writer.line(String(y), labelX, y - 1.5, 10, { size: 7 })
  doc.setLineWidth(0.5)
  for (const [x, y, dx, dy] of [[10, 10, 8, 8], [width - 10, 10, -8, 8], [10, height - 10, 8, -8], [width - 10, height - 10, -8, -8]] as const) {
    doc.line(x, y, x + dx, y)
    doc.line(x, y, x, y + dy)
  }
  doc.setDrawColor('#0f766e')
  doc.rect(margins.left, margins.top, width - margins.left - margins.right, height - margins.top - margins.bottom)

  const textWidth = width - margins.left - margins.right - 30
  const text = together([
    ...writer.paragraph('Printer alignment test', textWidth, { size: 14, bold: true }),
    space(2),
    ...[
      'Print this page on your letterhead at 100% or “Actual size”. Turn “Fit to page” off.',
      'The green box is where the quotation will print. It must not touch the printed letterhead.',
      'The numbers are millimetres from the edge of the paper. Check the mark at 100 with a ruler. If it is not 100 mm from the edge, note the difference.',
      'Change the margins in the app by that difference, save, and print this page again.',
    ].flatMap((step, index) => writer.paragraph(step, textWidth, {}, 6, `${index + 1}.`)),
    space(3),
    ...writer.paragraph(`Current margins: top ${margins.top}, left ${margins.left}, right ${margins.right}, bottom ${margins.bottom} mm`, textWidth, { size: 9 }),
  ])
  text.draw(margins.left + 18, margins.top + 12)
  return doc
}
