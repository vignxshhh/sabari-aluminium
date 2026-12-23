import type { UseQueryResult } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { buttonStyles } from '@/components/ui/button'
import { QueryView } from '@/components/ui/layout'
import { useObjectUrl } from '@/lib/useObjectUrl'
import type { FinishedPdf } from '@/pdf/render'

/** Shows a PDF on the page, with a link to open it for browsers that cannot. */
/** Warns about text the PDF font cannot show, such as Tamil letters or emoji. */
export function MissingCharacters({ pdf }: { pdf: FinishedPdf | undefined }) {
  if (!pdf?.missing.length) return null
  return (
    <p role="alert" className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
      These characters cannot be printed and appear as “?”: <strong>{pdf.missing.slice(0, 20).join(' ')}</strong>. Edit the quotation and use English letters
      instead.
    </p>
  )
}

export function PdfPreview({ pdf }: { pdf: UseQueryResult<FinishedPdf> }) {
  const url = useObjectUrl(pdf.data?.blob)
  return (
    <QueryView query={pdf}>
      {() => (
        <div>
          <MissingCharacters pdf={pdf.data} />
          {navigator.pdfViewerEnabled && url && (
            <iframe src={`${url}#toolbar=0&navpanes=0&view=FitH`} title="Quotation preview" className="h-[75dvh] w-full rounded-lg border bg-slate-100 xl:h-[calc(100dvh-13rem)]" />
          )}
          <a href={url} target="_blank" rel="noreferrer" className={buttonStyles({ variant: navigator.pdfViewerEnabled ? 'ghost' : 'primary', size: navigator.pdfViewerEnabled ? 'sm' : 'md', className: 'mt-2' })}>
            <ExternalLink /> Open PDF in a new tab
          </a>
        </div>
      )}
    </QueryView>
  )
}
