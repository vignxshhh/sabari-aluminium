import { Download, MessageCircle, Pencil, Printer } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/app/AppLayout'
import { Button, buttonStyles } from '@/components/ui/button'
import { Select } from '@/components/ui/form'
import { Card, QueryView, StatusBadge } from '@/components/ui/layout'
import { ActionMenu } from '@/components/ui/menu'
import { PRINT_MODES, type PrintMode } from '@/domain/company'
import { formatINR } from '@/domain/currency'
import { useCompany } from '@/features/settings/api'
import { formatDate, formatDateTime, todayInIndia } from '@/lib/dates'
import { type Quotation, useQuotation, useRevisions } from '../api'
import { TotalPanel } from '../builder/SummaryCard'
import { useDownloadPdf, useQuotationPdf, withCompany } from '../usePdf'
import { usePrintSettings } from '../usePrintSettings'
import { useQuotationActions } from '../useQuotationActions'
import { PdfPreview } from './PdfPreview'
import { PrintDialog } from './PrintDialog'
import { ShareDialog } from './ShareDialog'

export function QuotationPage() {
  const { id } = useParams()
  const quotation = useQuotation(id)
  const company = useCompany()
  return (
    <>
      {!quotation.data && <PageHeader title="Quotation" />}
      <QueryView query={quotation}>
        {(current) => <QueryView query={company}>{(details) => <QuotationView key={id} current={current} company={details} />}</QueryView>}
      </QueryView>
    </>
  )
}

const effectiveStatus = ({ status, valid_until }: Quotation) =>
  status === 'sent' && valid_until && valid_until < todayInIndia() ? 'expired' : status

/** `?revision=n` shows an earlier issued version; `?open=print` or `?open=share` opens that dialog. */
function QuotationView({ current, company }: { current: Quotation; company: Quotation['content']['company'] }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const revisions = useRevisions(current.id)
  const settings = usePrintSettings()
  const { print } = settings
  const menuFor = useQuotationActions(() => navigate('/quotations', { replace: true }))
  const [mode, setMode] = useState<PrintMode>(() => (params.get('open') === 'print' ? print.letterheadMode : 'plain'))
  const download = useDownloadPdf()

  const wanted = params.get('revision')
  const old = wanted === null ? undefined : revisions.data?.find((item) => String(item.revision_number) === wanted)
  const quotation = useMemo(() => old?.snapshot ?? withCompany(current, company), [old, current, company])

  const dialog = params.get('open')
  const setDialog = (name: 'print' | 'share' | null) =>
    setParams(
      (now) => {
        if (name) now.set('open', name)
        else now.delete('open')
        return now
      },
      { replace: true },
    )
  const openPrint = () => {
    if (mode === 'plain') setMode(print.letterheadMode)
    setDialog('print')
  }
  const pdf = useQuotationPdf(quotation, { mode, print, showReserved: mode !== 'plain' }, wanted === null || revisions.isFetched)
  const { content } = quotation
  const status = effectiveStatus(quotation)

  return (
    <>
      <PageHeader title={current.quotation_number} back={{ to: '/quotations', label: 'all quotations' }}>
        {!old && !current.archived_at && (
          <Link to={`/quotations/${current.id}/edit`} className={buttonStyles({ variant: 'outline' })}>
            <Pencil /> <span className="max-sm:sr-only">Edit</span>
          </Link>
        )}
        {!old && (
          <ActionMenu label="More actions" items={menuFor({ ...current, status: effectiveStatus(current) })} />
        )}
      </PageHeader>

      {old && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warning-soft px-4 py-3 text-warning-strong">
          <span>You are viewing an earlier version, replaced on {formatDateTime(old.created_at)}.</span>
          <Button variant="outline" size="sm" onClick={() => setParams({}, { replace: true })}>
            Show the current version
          </Button>
        </div>
      )}
      {!old && current.archived_at && <p className="mb-4 rounded-lg bg-secondary px-4 py-3">This quotation is archived. Restore it from the menu above to edit it.</p>}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-6">
        <Card
          className="max-xl:order-2"
          title="Preview"
          action={
            <Select aria-label="Preview layout" className="max-w-64" value={mode} onChange={(event) => setMode(event.target.value as PrintMode)}>
              {Object.entries(PRINT_MODES).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          }
        >
          <PdfPreview pdf={pdf} />
        </Card>
        <div className="space-y-5">
          <Card>
            <div className="-mt-4 mb-4">
              <TotalPanel total={quotation.grand_total}>
                <span className="text-foreground">
                  <StatusBadge status={status} />
                </span>
              </TotalPanel>
            </div>
            <div className="grid gap-2">
              <Button loading={download.isPending} onClick={() => download.mutate(quotation)}>
                <Download /> Download PDF
              </Button>
              <Button variant="outline" onClick={openPrint}>
                <Printer /> Print
              </Button>
              <Button variant="outline" onClick={() => setDialog('share')}>
                <MessageCircle /> Share on WhatsApp
              </Button>
            </div>
            {status === 'draft' && <p className="mt-3 text-[13px] text-muted-foreground">Drafts are printed with a DRAFT mark. Mark it as Sent from the menu to remove it.</p>}
          </Card>
          <Card title="Details">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <Detail label="Customer">
                {current.customer_id ? (
                  <Link className="text-brand underline-offset-2 hover:underline" to={`/customers/${current.customer_id}`}>
                    {content.customer.name}
                  </Link>
                ) : (
                  content.customer.name
                )}
              </Detail>
              <Detail label="Mobile">{content.customer.phone}</Detail>
              <Detail label="Date">{formatDate(content.quotationDate)}</Detail>
              <Detail label="Valid until">{formatDate(content.validUntil)}</Detail>
              <Detail label="Project">{content.projectName}</Detail>
              <Detail label="Reference">{content.referenceNumber}</Detail>
              <Detail label="Prepared by">{content.preparedBy}</Detail>
              <Detail label="Last saved">{formatDateTime(quotation.updated_at)}</Detail>
            </dl>
          </Card>
          {Boolean(revisions.data?.length) && (
            <Card title="Earlier versions">
              <ul className="space-y-2">
                {revisions.data!.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3">
                    <span>
                      {item.revision_number ? `Rev. ${item.revision_number}` : 'First issue'}
                      <span className="block text-[13px] text-muted-foreground">
                        {formatINR(item.snapshot.grand_total)} · replaced {formatDateTime(item.created_at)}
                      </span>
                    </span>
                    <Button variant="outline" size="sm" disabled={old?.id === item.id} onClick={() => setParams({ revision: String(item.revision_number) })}>
                      View
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      {dialog === 'print' && <PrintDialog quotation={quotation} settings={settings} mode={mode} onMode={setMode} onClose={() => setDialog(null)} />}
      {dialog === 'share' && <ShareDialog quotation={quotation} print={print} onClose={() => setDialog(null)} />}
    </>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  if (!children) return null
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right wrap-anywhere">{children}</dd>
    </>
  )
}
