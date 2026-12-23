import { useMutation } from '@tanstack/react-query'
import { Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { MarginFields, marginText, parseMargins } from '@/components/MarginFields'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Disclosure } from '@/components/ui/disclosure'
import { PRINT_MODES, type PrintMode } from '@/domain/company'
import { printPdf, renderCalibration } from '@/pdf/render'
import type { Quotation } from '../api'
import { useQuotationPdf } from '../usePdf'
import type { usePrintSettings } from '../usePrintSettings'
import { MissingCharacters } from './PdfPreview'

interface PrintDialogProps {
  quotation: Quotation
  settings: ReturnType<typeof usePrintSettings>
  mode: PrintMode
  onMode: (mode: PrintMode) => void
  onClose: () => void
}

export function PrintDialog({ quotation, settings, mode, onMode, onClose }: PrintDialogProps) {
  const { print, hasOwn, saveOwn, clearOwn } = settings
  // Prepared before the button is pressed, because browsers only allow printing straight after a click.
  const pdf = useQuotationPdf(quotation, { mode, print })
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Print ${quotation.quotation_number}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button loading={pdf.isFetching} disabled={!pdf.data} onClick={() => pdf.data && printPdf(pdf.data.blob)}>
            <Printer /> Print
          </Button>
        </>
      }
    >
      <MissingCharacters pdf={pdf.data} />
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">Paper in the printer</legend>
        {(Object.keys(PRINT_MODES) as PrintMode[]).map((value) => (
          <label
            key={value}
            className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-checked:border-brand has-checked:bg-brand-soft"
          >
            <input
              type="radio"
              name="print-mode"
              className="mt-0.5 size-4 accent-brand"
              checked={mode === value}
              onChange={() => onMode(value)}
            />
            <span>
              <span className="block font-medium">{PRINT_MODES[value].label}</span>
              <span className="text-[13px] text-muted-foreground">{PRINT_MODES[value].hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {pdf.error && (
        <p role="alert" className="mt-3 text-destructive">
          {pdf.error.message}
        </p>
      )}
      {mode !== 'plain' && (
        <>
          <p className="mt-4 rounded-lg bg-warning-soft px-3 py-2 text-warning-strong">
            In the print window, choose <strong>Actual size</strong> or <strong>100%</strong>. “Fit to page” moves the text.
          </p>
          <Alignment key={JSON.stringify([print.first, print.next, mode])} {...{ print, mode, hasOwn, saveOwn, clearOwn }} />
        </>
      )}
    </Dialog>
  )
}

type AlignmentProps = ReturnType<typeof usePrintSettings> & { mode: Exclude<PrintMode, 'plain'> }

function Alignment({ print, mode, hasOwn, saveOwn, clearOwn }: AlignmentProps) {
  const [first, setFirst] = useState(() => marginText(print.first))
  const [next, setNext] = useState(() => marginText(print.next))
  const margins = parseMargins(first)
  const nextMargins = parseMargins(next)
  const test = useMutation({ mutationFn: async () => printPdf(await renderCalibration(margins!)) })
  return (
    <Disclosure className="mt-4" summary="Adjust to fit the letterhead">
      <div className="space-y-4">
        <MarginFields legend={mode === 'letterhead_first' ? 'First page' : 'Every page'} value={first} onChange={setFirst} />
        {mode === 'letterhead_first' && <MarginFields legend="Later pages" value={next} onChange={setNext} />}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={!margins} loading={test.isPending} onClick={() => test.mutate()}>
            Print test page
          </Button>
          <Button
            size="sm"
            disabled={!margins || !nextMargins}
            onClick={() => {
              saveOwn({ letterheadMode: mode, first: margins!, next: nextMargins! })
              toast.success('Alignment saved on this computer')
            }}
          >
            Save for this computer
          </Button>
          {hasOwn && (
            <Button variant="ghost" size="sm" onClick={clearOwn}>
              Use the shared settings
            </Button>
          )}
        </div>
      </div>
    </Disclosure>
  )
}
