/**
 * A small page layout engine on top of jsPDF. Content is a list of blocks, each measured before
 * it is drawn, so page breaks can respect different margins on the first and later pages.
 * All positions are millimetres; font sizes are points.
 */
import { jsPDF } from 'jspdf'
import type { Margins } from '@/domain/company'

export const PAGE = { width: 210, height: 297 }
export const NAVY = '#1e2a5a'
export const GREY = '#555555'
export const RULE = '#9aa3b5'
const INK = '#111111'
const POINT = 25.4 / 72
const LINE_SPACING = 1.3

export interface Fonts {
  /** Base64 contents of the font files. */
  regular: string
  bold: string
}

export interface Block {
  height: number
  draw: (x: number, y: number) => void
  /** Stay on the same page as the next block, when they fit on one page. */
  keepWithNext?: boolean
  /** Drawn again at the top of the page when this block starts a new one. */
  repeatHeader?: Block
}

export interface TextOptions {
  size?: number
  bold?: boolean
  color?: string
  align?: 'left' | 'center' | 'right'
}

const REPLACEMENTS: [RegExp, string][] = [
  [/\r\n?|[\v\f\u0085\u2028\u2029]/g, '\n'],
  [/\t/g, ' '],
  // Invisible characters that arrive with pasted text.
  // eslint-disable-next-line no-control-regex
  [/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]|\uFE0E|\uFE0F/g, ''],
  [/[→➔➜⇒]/g, '->'],
  [/←/g, '<-'],
  [/≤/g, '<='],
  [/≥/g, '>='],
  [/[⌀∅]/g, 'Ø'],
  [/[●★■▪◦‣]/g, '•'],
  [/[✕✖]/g, '×'],
  [/㎡/g, 'm²'],
]

/** Swaps symbols the font lacks for ones it has, and removes invisible characters. */
export const printable = (text: string) =>
  REPLACEMENTS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text.normalize('NFC'))

export function createPdf(fonts: Fonts, title: string, author = ''): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.addFileToVFS('regular.ttf', fonts.regular)
  doc.addFont('regular.ttf', 'Noto', 'normal')
  doc.addFileToVFS('bold.ttf', fonts.bold)
  doc.addFont('bold.ttf', 'Noto', 'bold')
  doc.setProperties({ title, author })
  return doc
}

export class Writer {
  /** Characters the font does not have. They print as "?", and the user is told. */
  readonly missing = new Set<string>()

  constructor(
    readonly doc: jsPDF,
    readonly baseSize: number,
  ) {}

  private use({ size = this.baseSize, bold = false, color = INK }: TextOptions) {
    this.doc.setFont('Noto', bold ? 'bold' : 'normal')
    this.doc.setFontSize(size)
    this.doc.setTextColor(color)
  }

  private clean(text: string): string {
    const { metadata } = this.doc.getFont() as unknown as { metadata: { characterToGlyph(code: number): number } }
    return Array.from(printable(text), (character) => {
      const code = character.codePointAt(0)!
      if (character === '\n' || (code <= 0xffff && metadata.characterToGlyph(code))) return character
      this.missing.add(character)
      return '?'
    }).join('')
  }

  lineHeight = (size = this.baseSize) => size * POINT * LINE_SPACING

  width(text: string, options: TextOptions = {}): number {
    this.use(options)
    return this.doc.getTextWidth(this.clean(text))
  }

  wrap(text: string, width: number, options: TextOptions = {}): string[] {
    this.use(options)
    return this.doc.splitTextToSize(this.clean(text), width) as string[]
  }

  /** Draws one line whose top edge is at y. */
  line(text: string, x: number, y: number, width: number, options: TextOptions = {}) {
    this.use(options)
    const { size = this.baseSize, align = 'left' } = options
    const at = align === 'left' ? x : align === 'right' ? x + width : x + width / 2
    this.doc.text(this.clean(text), at, y + size * POINT * 1.02, { align })
  }

  /** A paragraph as one block per line, so that long text can continue on the next page. */
  paragraph(text: string, width: number, options: TextOptions = {}, indent = 0, marker = ''): Block[] {
    const height = this.lineHeight(options.size)
    return this.wrap(text, width - indent, options).map((line, index) => ({
      height,
      draw: (x, y) => {
        if (marker && index === 0) this.line(marker, x, y, indent, options)
        this.line(line, x + indent, y, width - indent, options)
      },
    }))
  }

  rule(x: number, y: number, width: number, color = RULE, thickness = 0.2) {
    this.doc.setDrawColor(color)
    this.doc.setLineWidth(thickness)
    this.doc.line(x, y, x + width, y)
  }

  /** The largest size that fits the box without changing the image's shape. */
  imageSize(image: string, maxWidth: number, maxHeight: number) {
    const properties = this.doc.getImageProperties(image)
    const scale = Math.min(maxWidth / properties.width, maxHeight / properties.height)
    return { width: properties.width * scale, height: properties.height * scale }
  }

  image(image: string, x: number, y: number, size: { width: number; height: number }) {
    this.doc.addImage(image, x, y, size.width, size.height)
  }
}

export const space = (height: number): Block => ({ height, draw: () => {} })

/** Keeps the blocks on one page when they fit on one. */
export const chain = (blocks: Block[]): Block[] =>
  blocks.map((block, index) => ({ ...block, keepWithNext: index < blocks.length - 1 }))

/** Joins blocks into one that is never split. */
export function together(blocks: Block[]): Block {
  return {
    height: blocks.reduce((total, block) => total + block.height, 0),
    draw: (x, y) => {
      for (const block of blocks) {
        block.draw(x, y)
        y += block.height
      }
    },
  }
}

interface FlowOptions {
  margins: { first: Margins; next: Margins }
  /** Draws whatever belongs behind the text of a page. */
  onPageStart?: (page: number) => void
}

/** Draws the blocks, starting new pages where needed. */
export function flow(doc: jsPDF, blocks: Block[], { margins, onPageStart }: FlowOptions) {
  let page = 1
  const current = () => (page === 1 ? margins.first : margins.next)
  const bottom = () => PAGE.height - current().bottom
  let y = current().top
  onPageStart?.(page)

  blocks.forEach((block, index) => {
    // The height of this block and everything it must stay with.
    let needed = block.height
    for (let at = index; blocks[at]?.keepWithNext && blocks[at + 1]; at++) needed += blocks[at + 1]!.height
    const nextPageHeight =
      PAGE.height - margins.next.top - margins.next.bottom - (block.repeatHeader?.height ?? 0)
    // A group too tall for any page breaks wherever it has to.
    if (needed > nextPageHeight) needed = block.height
    const atTop = y <= current().top

    if (y + needed > bottom() + 0.01 && !atTop) {
      doc.addPage()
      page += 1
      y = current().top
      onPageStart?.(page)
      if (block.repeatHeader) {
        block.repeatHeader.draw(current().left, y)
        y += block.repeatHeader.height
      }
    }
    block.draw(current().left, y)
    y += block.height
  })
}
