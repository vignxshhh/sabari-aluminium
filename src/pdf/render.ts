import type { BrandImage, Margins } from '@/domain/company'
import { AppError } from '@/lib/supabase'
import type { Fonts } from './flow'
import boldUrl from './fonts/NotoSans-Bold.ttf?url'
import regularUrl from './fonts/NotoSans-Regular.ttf?url'
import type { QuotationDocumentInput } from './quotationDocument'

export async function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

let fonts: Promise<Fonts> | undefined

function loadFonts(): Promise<Fonts> {
  const load = async (url: string) => {
    const reply = await fetch(url)
    if (!reply.ok) throw new Error(`Font not found: ${url}`)
    return (await toDataUrl(await reply.blob())).split(',')[1]!
  }
  fonts ??= Promise.all([load(regularUrl), load(boldUrl)]).then(([regular, bold]) => ({ regular, bold }))
  // A failed download may work next time.
  fonts.catch(() => (fonts = undefined))
  return fonts
}

/** The PDF code loads the first time it is needed, to keep the app quick to open. */
async function render<T>(build: (documents: typeof import('./quotationDocument'), fonts: Fonts) => T): Promise<T> {
  try {
    const [documents, loaded] = await Promise.all([import('./quotationDocument'), loadFonts()])
    return build(documents, loaded)
  } catch (error) {
    console.error(error)
    throw new AppError('The PDF could not be created. Check the internet connection and try again.')
  }
}

export interface FinishedPdf {
  blob: Blob
  /** Characters that could not be printed. */
  missing: string[]
  /** Uploaded images that no longer exist. */
  missingImages?: BrandImage[]
}

export const renderQuotation = (input: QuotationDocumentInput) =>
  render((documents, loaded): FinishedPdf => {
    const { doc, missing } = documents.buildQuotationPdf(input, loaded)
    return { blob: doc.output('blob'), missing }
  })
export const renderCalibration = (margins: Margins) =>
  render((documents, loaded) => documents.buildCalibrationPdf(margins, loaded).output('blob'))

/** Opens the browser's print window for a PDF. */
export function printPdf(blob: Blob) {
  const url = URL.createObjectURL(blob)
  if (!navigator.pdfViewerEnabled) {
    // Phones usually cannot print from inside a page, so open the PDF on its own.
    window.open(url, '_blank')
    return
  }
  document.getElementById('print-frame')?.remove()
  const frame = document.createElement('iframe')
  frame.id = 'print-frame'
  frame.title = 'Printing'
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'
  frame.src = url
  frame.onload = () => {
    try {
      frame.contentWindow!.focus()
      frame.contentWindow!.print()
    } catch {
      window.open(url, '_blank')
    }
  }
  document.body.append(frame)
}

export function downloadBlob(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
