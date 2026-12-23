import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/app/AppLayout'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorState, Loading } from '@/components/ui/layout'
import type { Company } from '@/domain/company'
import { newGroup, newId, newQuotation, toEditable } from '@/domain/factory'
import type { QuotationContent, StoredStatus } from '@/domain/types'
import { useProfile } from '@/features/auth/AuthProvider'
import { customerToDetails, useCustomer } from '@/features/customers/api'
import { useCompany } from '@/features/settings/api'
import { addDays, formatDateTime, todayInIndia } from '@/lib/dates'
import { readDraft, removeDraft } from '@/lib/drafts'
import { useQuotation } from '../api'
import { type FormStart, QuotationForm } from './QuotationForm'

function startingContent(company: Company, preparedBy: string): QuotationContent {
  const today = todayInIndia()
  return newQuotation({
    quotationDate: today,
    validUntil: company.default_validity_days ? addDays(today, company.default_validity_days) : '',
    preparedBy,
    groups: [newGroup({ pricingMethod: company.default_pricing_method })],
    gst: {
      mode: company.default_gst_mode,
      rate: company.default_gst_mode === 'none' ? '' : String(company.default_gst_rate ?? ''),
    },
    roundOff: company.default_round_off,
    roundingInches: String(company.default_rounding_inches),
    terms: company.terms.filter((term) => term.isDefault).map((term) => term.text),
  })
}

/** Create, edit (/:id/edit), duplicate (?copy=id) or start from a customer (?customer=id). */
export function QuotationEditorPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const copyId = params.get('copy')
  // A new form, with a new ID, for each separate thing being opened.
  return <Editor key={`${id}|${params}`} id={id} copyId={copyId} customerId={params.get('customer')} recover={params.has('recover')} />
}

interface EditorProps {
  id: string | undefined
  copyId: string | null
  customerId: string | null
  recover: boolean
}

function Editor({ id, copyId, customerId, recover }: EditorProps) {
  const profile = useProfile()
  const company = useCompany()
  const source = useQuotation(id ?? copyId)
  const customer = useCustomer(customerId)
  const draftSlot = id ?? 'new'
  const [draft, setDraft] = useState(() => readDraft(draftSlot))
  const [useDraft, setUseDraft] = useState(recover)
  const [newQuotationId] = useState(newId)

  const failed = [company, source, customer].find((query) => query.error && !query.data)
  const waiting = !company.data || ((id || copyId) && !source.data) || (customerId && !customer.data)

  const start = useMemo((): FormStart | null => {
    if (waiting || !company.data) return null
    const saved = id ? source.data! : null
    if (draft && useDraft) {
      return {
        id: draft.id,
        version: draft.version,
        number: saved?.quotation_number ?? null,
        status: draft.status as StoredStatus,
        content: draft.content,
        isRevision: Boolean(saved && saved.status !== 'draft'),
        unsaved: true,
      }
    }
    if (saved) {
      return {
        id: saved.id,
        version: saved.version,
        number: saved.quotation_number,
        // A revised quotation has not been seen by the customer yet.
        status: 'draft',
        content: toEditable(saved.content),
        isRevision: saved.status !== 'draft',
        unsaved: false,
      }
    }
    const fresh = startingContent(company.data, profile.full_name)
    const content: QuotationContent = source.data
      ? { ...toEditable(source.data.content), quotationDate: fresh.quotationDate, validUntil: fresh.validUntil, preparedBy: fresh.preparedBy }
      : customer.data
        ? { ...fresh, customerId: customer.data.id, customer: customerToDetails(customer.data) }
        : fresh
    return {
      id: newQuotationId,
      version: 0,
      number: null,
      status: source.data ? 'draft' : company.data.default_status,
      content,
      isRevision: false,
      unsaved: Boolean(source.data),
    }
    // Later background refreshes must not replace what is being edited.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, draft, useDraft])

  const title = id ? 'Edit quotation' : 'Create Quotation'
  if (failed?.error) {
    return (
      <>
        <PageHeader title={title} />
        <ErrorState error={failed.error} onRetry={() => failed.refetch()} />
      </>
    )
  }
  if (!start || !company.data) {
    return (
      <>
        <PageHeader title={title} />
        <Loading />
      </>
    )
  }
  if (source.data?.archived_at && id) {
    return (
      <>
        <PageHeader title={title} />
        <EmptyState title="This quotation is archived">Restore it from the archive before editing it.</EmptyState>
      </>
    )
  }
  if (draft && !useDraft) {
    return (
      <>
        <PageHeader title={title} />
        <EmptyState
          title="Continue your unsaved work?"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setUseDraft(true)}>Continue where I left off</Button>
              <Button
                variant="outline"
                onClick={() => {
                  removeDraft(draftSlot)
                  setDraft(null)
                }}
              >
                Discard it
              </Button>
            </div>
          }
        >
          {`An unsaved quotation${draft.content.customer.name ? ` for ${draft.content.customer.name}` : ''} from ${formatDateTime(draft.savedAt)} was kept on this computer.`}
        </EmptyState>
      </>
    )
  }
  return <QuotationForm start={start} company={company.data} draftSlot={draftSlot} />
}
