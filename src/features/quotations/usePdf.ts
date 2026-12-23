import { type QueryClient, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PrintMode, PrintPreferences } from '@/domain/company'
import { loadBrandImages } from '@/features/settings/assets'
import { renderQuotation } from '@/pdf/render'
import type { Quotation } from './api'

export interface PdfOptions {
  mode: PrintMode
  print: PrintPreferences
  /** Shade the letterhead area. For preview only. */
  showReserved?: boolean
}

const pdfQuery = (queryClient: QueryClient, quotation: Quotation, options: PdfOptions) =>
  queryOptions({
    queryKey: ['pdf', quotation.id, quotation.version, quotation.revision_number, options],
    staleTime: Infinity,
    gcTime: 60_000,
    queryFn: async () =>
      renderQuotation({
        number: quotation.quotation_number,
        revision: quotation.revision_number,
        isDraft: quotation.status === 'draft',
        content: quotation.content,
        images: await loadBrandImages(queryClient, quotation.content.company),
        ...options,
      }),
  })

/** The finished PDF, prepared in the background and reused by preview, print, download and share. */
export const useQuotationPdf = (quotation: Quotation, options: PdfOptions, enabled = true) =>
  useQuery({ ...pdfQuery(useQueryClient(), quotation, options), enabled })

export const createQuotationPdf = (queryClient: QueryClient, quotation: Quotation, options: PdfOptions) =>
  queryClient.fetchQuery(pdfQuery(queryClient, quotation, options))
