import { Copy, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Textarea } from '@/components/ui/form'
import type { PrintPreferences } from '@/domain/company'
import { isPhone, normalisePhone } from '@/domain/validation'
import { pdfFileName } from '@/pdf/fileName'
import { downloadBlob } from '@/pdf/render'
import { type Quotation, useSetStatus } from '../api'
import { useQuotationPdf } from '../usePdf'
import { MissingCharacters } from './PdfPreview'

const messageFrom = (company: string) => `Dear Customer,

Please find attached the quotation for your aluminium fabrication requirements.

Thank you for choosing ${company}.`

export function ShareDialog({ quotation, print, onClose }: { quotation: Quotation; print: PrintPreferences; onClose: () => void }) {
  const [message, setMessage] = useState(() => messageFrom(quotation.content.company.company_name))
  const [step, setStep] = useState<'start' | 'attach' | 'done'>('start')
  const setStatus = useSetStatus()
  // Ready before the button is pressed, because browsers only allow sharing straight after a click.
  const pdf = useQuotationPdf(quotation, { mode: 'plain', print })
  const { customer } = quotation.content
  const isDraft = quotation.status === 'draft'

  const share = async () => {
    if (!pdf.data) return
    const name = pdfFileName(quotation.quotation_number, customer.name, quotation.revision_number)
    const file = new File([pdf.data.blob], name, { type: 'application/pdf' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: message })
        setStep('done')
        return
      } catch (error) {
        // Closing the share window is not a problem to report.
        if ((error as Error).name === 'AbortError') return
      }
    }
    const phone = isPhone(customer.phone) ? `91${normalisePhone(customer.phone)}` : ''
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
    downloadBlob(pdf.data.blob, name)
    setStep('attach')
  }
  const copy = () =>
    navigator.clipboard.writeText(message).then(
      () => toast.success('Message copied'),
      () => toast.error('Could not copy. Select the message and copy it yourself.'),
    )
  const markSent = (then?: () => void) =>
    setStatus.mutate(
      { id: quotation.id, status: 'sent', version: quotation.version },
      {
        onSuccess: () => {
          toast.success('Marked as Sent')
          then?.()
        },
      },
    )

  return (
    <Dialog
      open
      onClose={onClose}
      title="Share on WhatsApp"
      footer={
        <>
          <Button variant="outline" onClick={copy}>
            <Copy /> Copy message
          </Button>
          <Button loading={pdf.isFetching || setStatus.isPending} disabled={!pdf.data} onClick={share}>
            <Send /> Share PDF
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <MissingCharacters pdf={pdf.data} />
        {isDraft && step === 'start' && (
          <div className="rounded-lg bg-warning-soft px-3 py-3 text-warning-strong">
            <p className="mb-2">This is still a draft, so the PDF is marked DRAFT. Mark it as Sent first to remove the mark.</p>
            <Button variant="outline" size="sm" loading={setStatus.isPending} onClick={() => markSent()}>
              Mark as Sent
            </Button>
          </div>
        )}
        {step === 'attach' && (
          <p role="status" className="rounded-lg bg-info-soft px-3 py-3 text-info-strong">
            The PDF was downloaded and WhatsApp was opened. <strong>Please attach the downloaded PDF</strong> to the message before sending.
          </p>
        )}
        {isDraft && step !== 'start' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-3">
            <span>Did you send this quotation?</span>
            <Button size="sm" loading={setStatus.isPending} onClick={() => markSent(onClose)}>
              Yes, mark as Sent
            </Button>
          </div>
        )}
        {pdf.error && (
          <p role="alert" className="text-destructive">
            {pdf.error.message}
          </p>
        )}
        <Field label="Message" hint={isPhone(customer.phone) ? `WhatsApp opens for ${customer.phone}.` : 'No mobile number is saved, so choose the contact in WhatsApp.'}>
          {(props) => <Textarea {...props} rows={7} value={message} onChange={(event) => setMessage(event.target.value)} />}
        </Field>
      </div>
    </Dialog>
  )
}
