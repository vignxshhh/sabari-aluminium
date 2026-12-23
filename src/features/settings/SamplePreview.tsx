import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Card } from '@/components/ui/layout'
import { newGroup, newQuotation, newRow } from '@/domain/factory'
import type { Company, PrintMode, PrintPreferences } from '@/domain/company'
import { PdfPreview } from '@/features/quotations/view/PdfPreview'
import { todayInIndia } from '@/lib/dates'
import { useDebounced } from '@/lib/useDebounced'
import { renderQuotation } from '@/pdf/render'
import { loadBrandImages } from './assets'

const SAMPLE = newQuotation({
  groups: [
    newGroup({
      productName: 'Aluminium Sliding Window',
      descriptionEdited: true,
      description: 'Example only, to show how your settings will print.',
      rows: Array.from({ length: 34 }, (_, index) => newRow({ widthFt: '9', heightFt: '6', quantity: '2', rate: '370', location: `Room ${index + 1}` })),
    }),
  ],
})

/** An example two-page quotation using settings that may not be saved yet. */
export function SamplePreview({ company, print, mode }: { company: Company; print: PrintPreferences; mode: PrintMode }) {
  const queryClient = useQueryClient()
  const settings = useDebounced({ company, print, mode }, 500)
  const pdf = useQuery({
    queryKey: ['sample-pdf', settings],
    placeholderData: keepPreviousData,
    gcTime: 0,
    queryFn: async () =>
      renderQuotation({
        number: 'SA-0000-0000',
        revision: 0,
        isDraft: false,
        content: { ...SAMPLE, quotationDate: todayInIndia(), customer: { ...SAMPLE.customer, name: 'Example customer', billingAddress: 'Chennai' }, company: settings.company },
        images: (await loadBrandImages(queryClient, settings.company)).images,
        mode: settings.mode,
        print: settings.print,
        showReserved: settings.mode !== 'plain',
      }),
  })
  return (
    <Card title="Preview">
      <PdfPreview pdf={pdf} />
    </Card>
  )
}
