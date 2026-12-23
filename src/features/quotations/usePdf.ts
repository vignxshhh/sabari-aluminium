import { type QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CompanySnapshot, PrintMode, PrintPreferences } from '@/domain/company'
import { useCompany } from '@/features/settings/api'
import { loadBrandImages, missingImagesText } from '@/features/settings/assets'
import { pdfFileName } from '@/pdf/fileName'
import { downloadBlob, renderQuotation } from '@/pdf/render'
import { fetchQuotation, type Quotation } from './api'
import { usePrintSettings } from './usePrintSettings'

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
    queryFn: async () => {
      const { images, missingImages } = await loadBrandImages(queryClient, quotation.content.company)
      const pdf = await renderQuotation({
        number: quotation.quotation_number,
        revision: quotation.revision_number,
        isDraft: quotation.status === 'draft',
        content: quotation.content,
        images,
        ...options,
      })
      return { ...pdf, missingImages }
    },
  })

/** The finished PDF, prepared in the background and reused by preview, print, download and share. */
export const useQuotationPdf = (quotation: Quotation, options: PdfOptions, enabled = true) =>
  useQuery({ ...pdfQuery(useQueryClient(), quotation, options), enabled })

/** A draft always shows the present company details; an issued quotation keeps its own. */
export const withCompany = (quotation: Quotation, company: CompanySnapshot): Quotation =>
  quotation.status === 'draft' ? { ...quotation, content: { ...quotation.content, company } } : quotation

/** Creates and downloads the plain A4 version of a quotation, given the quotation or its ID. */
export function useDownloadPdf() {
  const queryClient = useQueryClient()
  const { print } = usePrintSettings()
  const company = useCompany()
  return useMutation({
    mutationFn: async (source: Quotation | string) => {
      let quotation = typeof source === 'string' ? await fetchQuotation(source) : source
      if (typeof source === 'string' && company.data) quotation = withCompany(quotation, company.data)
      const { blob, missingImages } = await queryClient.fetchQuery(pdfQuery(queryClient, quotation, { mode: 'plain', print }))
      downloadBlob(blob, pdfFileName(quotation.quotation_number, quotation.content.customer.name, quotation.revision_number))
      if (missingImages.length) toast.warning(missingImagesText(missingImages))
    },
  })
}
