import { useQueryClient } from '@tanstack/react-query'
import { Eye, Plus, Save } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/app/AppLayout'
import { Button } from '@/components/ui/button'
import { Dialog, useConfirm } from '@/components/ui/dialog'
import { calculateQuotation } from '@/domain/calculations'
import type { Company } from '@/domain/company'
import { formatINR } from '@/domain/currency'
import { copyGroup, newGroup, newId } from '@/domain/factory'
import type { QuotationContent, QuotationGroup, StoredStatus } from '@/domain/types'
import { insertAfter, move } from '@/lib/arrays'
import { removeDraft, writeDraft } from '@/lib/drafts'
import { AppError } from '@/lib/supabase'
import { useRefreshQuotations } from '../api'
import { CustomerSection } from './CustomerSection'
import { DetailsSection } from './DetailsSection'
import { ErrorProvider, findErrors, type Strictness, useLiveErrors } from './errors'
import { ExtrasSection } from './ExtrasSection'
import { type GroupAction, GroupEditor, type GroupUpdate } from './GroupEditor'
import { SummaryCard } from './SummaryCard'
import { TermsSection } from './TermsSection'
import { useQuotationSave } from './useQuotationSave'

export interface FormStart {
  id: string
  /** 0 for a quotation that has never been saved. */
  version: number
  number: string | null
  status: StoredStatus
  content: QuotationContent
  /** The quotation was already given to the customer, so saving keeps the old version. */
  isRevision: boolean
  /** True when the starting content is itself unsaved work, such as a recovered draft. */
  unsaved: boolean
}

interface QuotationFormProps {
  start: FormStart
  company: Company
  /** Where the recovery copy is kept. */
  draftSlot: string
}

export function QuotationForm({ start, company, draftSlot }: QuotationFormProps) {
  const navigate = useNavigate()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const refresh = useRefreshQuotations()
  const save = useQuotationSave(start.id, start.version)

  const [content, setContent] = useState(start.content)
  const [status, setStatus] = useState(start.status)
  const [strictness, setStrictness] = useState<Strictness>('draft')
  const [saving, setSaving] = useState<'draft' | 'save' | 'preview' | null>(null)
  const [conflict, setConflict] = useState(false)
  const [problem, setProblem] = useState<string>()
  /** Changes after each draft save, while the form stays open. */
  const [base, setBase] = useState({ version: start.version, isRevision: start.isRevision })
  const dirty = useRef(start.unsaved)
  const busy = useRef(false)

  const result = useMemo(() => calculateQuotation(content), [content])
  const errors = useLiveErrors(content, strictness)

  const change = useCallback((values: Partial<QuotationContent>) => {
    dirty.current = true
    setContent((current) => ({ ...current, ...values }))
  }, [])
  const changeStatus = useCallback((next: StoredStatus) => {
    dirty.current = true
    setStatus(next)
  }, [])
  const changeGroups = useCallback((update: (groups: QuotationGroup[]) => QuotationGroup[]) => {
    dirty.current = true
    setContent((current) => ({ ...current, groups: update(current.groups) }))
  }, [])
  const updateGroup = useCallback(
    (id: string, update: GroupUpdate) => changeGroups((groups) => groups.map((group) => (group.id === id ? update(group) : group))),
    [changeGroups],
  )
  const groupAction = useCallback(
    (id: string, action: GroupAction) =>
      changeGroups((groups) => {
        const at = groups.findIndex((group) => group.id === id)
        return {
          duplicate: () => insertAfter(groups, at, copyGroup(groups[at]!)),
          up: () => move(groups, at, -1),
          down: () => move(groups, at, 1),
          delete: () => groups.filter((group) => group.id !== id),
        }[action]()
      }),
    [changeGroups],
  )

  // Keep a recovery copy shortly after each change, and again if the page is being closed.
  useEffect(() => {
    const write = () => {
      if (dirty.current) {
        writeDraft(draftSlot, { id: start.id, version: base.version, status, savedAt: new Date().toISOString(), content })
      }
    }
    const timer = setTimeout(write, 500)
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty.current) return
      write()
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeunload', warn)
    }
  }, [content, status, draftSlot, start.id, base.version])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    void confirm({
      title: 'Leave without saving?',
      description: 'This quotation has changes that are not saved.',
      confirmLabel: 'Leave and discard changes',
      cancelLabel: 'Keep editing',
      danger: true,
    }).then((leave) => {
      if (!leave) return blocker.reset()
      dirty.current = false
      removeDraft(draftSlot)
      blocker.proceed()
    })
  }, [blocker, confirm, draftSlot])

  const submit = async (action: 'draft' | 'save' | 'preview') => {
    if (busy.current) return
    const level: Strictness = action === 'draft' ? 'draft' : 'complete'
    setStrictness(level)
    const found = findErrors(content, level)
    if (Object.keys(found).length) {
      setProblem(undefined)
      toast.error('Please correct the highlighted fields.')
      // Wait for the messages to appear, then go to the first one.
      setTimeout(() => {
        const field = document.querySelector<HTMLElement>('#quotation-form [aria-invalid="true"], #quotation-form [role="alert"]')
        field?.closest('details')?.setAttribute('open', '')
        field?.scrollIntoView({ block: 'center' })
        field?.focus()
      })
      return
    }
    const unlock = () => {
      busy.current = false
      setSaving(null)
    }
    busy.current = true
    setSaving(action)
    setProblem(undefined)
    try {
      const saved = await save(content, action === 'draft' ? 'draft' : status)
      dirty.current = false
      removeDraft(draftSlot)
      queryClient.setQueryData(['quotations', 'one', saved.id], saved)
      void refresh()
      // The customer now has a record; saving again must not add them twice.
      setContent((current) => ({ ...current, customerId: saved.content.customerId }))
      setBase({ version: saved.version, isRevision: false })
      if (action === 'draft') setStatus('draft')
      toast.success(`${saved.quotation_number} saved`)
      const next = action === 'draft' ? `/quotations/${saved.id}/edit` : `/quotations/${saved.id}`
      if (next === window.location.pathname) return unlock()
      // The form stays locked until the next page replaces it, so nothing typed meanwhile is lost.
      navigate(next, { replace: action === 'draft' || start.version === 0 })
    } catch (error) {
      if (error instanceof AppError && error.kind === 'conflict') setConflict(true)
      else setProblem(`${(error as Error).message} Your work is still here.`)
      unlock()
    }
  }

  const saveAsCopy = () => {
    // Opens the same work as a new quotation, through the normal recovery path.
    writeDraft('new', { id: newId(), version: 0, status: 'draft', savedAt: new Date().toISOString(), content })
    dirty.current = false
    removeDraft(draftSlot)
    navigate('/quotations/new?recover=1')
  }
  const reloadLatest = async () => {
    dirty.current = false
    removeDraft(draftSlot)
    await queryClient.resetQueries({ queryKey: ['quotations', 'one', start.id] })
    navigate(`/quotations/${start.id}`)
  }

  return (
    <ErrorProvider value={errors}>
      <PageHeader title={start.number ? `Edit ${start.number}` : 'Create Quotation'}>
        <Button variant="outline" onClick={() => navigate(start.version ? `/quotations/${start.id}` : '/quotations')}>
          Cancel
        </Button>
      </PageHeader>
      <form
        id="quotation-form"
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-6"
        onSubmit={(event) => event.preventDefault()}
        // Enter in a text box must not press an unrelated button.
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
        }}
      >
        <div className="min-w-0 space-y-5" inert={saving !== null}>
          {base.isRevision && (
            <p role="status" className="rounded-lg bg-info-soft px-4 py-3 text-info-strong">
              This quotation was already issued. Saving keeps the issued version in its history and creates a new revision.
            </p>
          )}
          <CustomerSection customerId={content.customerId} customer={content.customer} onChange={change} isNew={start.version === 0} />
          <DetailsSection
            number={start.number}
            status={status}
            onStatus={changeStatus}
            onChange={change}
            quotationDate={content.quotationDate}
            validUntil={content.validUntil}
            projectName={content.projectName}
            referenceNumber={content.referenceNumber}
            preparedBy={content.preparedBy}
          />
          {content.groups.map((group, index) => (
            <GroupEditor
              key={group.id}
              group={group}
              index={index}
              count={content.groups.length}
              roundingInches={content.roundingInches}
              onUpdate={updateGroup}
              onAction={groupAction}
            />
          ))}
          {errors.groups && (
            <p role="alert" className="text-destructive">
              {errors.groups}
            </p>
          )}
          <Button
            variant="outline"
            className="h-12 w-full"
            onClick={() => changeGroups((groups) => [...groups, newGroup({ pricingMethod: company.default_pricing_method })])}
          >
            <Plus /> Add another product
          </Button>
          <ExtrasSection
            charges={content.charges}
            discount={content.discount}
            gst={content.gst}
            roundOff={content.roundOff}
            roundingInches={content.roundingInches}
            defaultGstRate={company.default_gst_rate === null ? '' : String(company.default_gst_rate)}
            onChange={change}
          />
          <TermsSection terms={content.terms} saved={company.terms} onChange={change} />
        </div>
        <div className="xl:sticky xl:top-22">
          <SummaryCard
            content={content}
            result={result}
            actions={
              <>
                {problem && (
                  <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-destructive">
                    {problem}
                  </p>
                )}
                <Button className="w-full" loading={saving === 'save'} disabled={!!saving} onClick={() => submit('save')}>
                  <Save /> Save quotation
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" loading={saving === 'draft'} disabled={!!saving} onClick={() => submit('draft')}>
                    Save draft
                  </Button>
                  <Button variant="outline" loading={saving === 'preview'} disabled={!!saving} onClick={() => submit('preview')}>
                    <Eye /> Preview
                  </Button>
                </div>
                <p className="text-center text-xs text-muted-foreground">Download, print and share open after saving.</p>
              </>
            }
          />
        </div>
        <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t bg-card px-4 py-3 shadow-popover xl:hidden">
          <span>
            <span className="block text-xs text-muted-foreground">Grand total</span>
            <span className="text-lg leading-tight font-semibold tabular-nums">{formatINR(result.grandTotal)}</span>
          </span>
          <Button loading={saving === 'save'} disabled={!!saving} onClick={() => submit('save')}>
            Save quotation
          </Button>
        </div>
      </form>
      <Dialog
        open={conflict}
        onClose={() => setConflict(false)}
        title="Someone else changed this quotation"
        description="It was saved by another person or in another window after you opened it. Your changes have not been saved."
        footer={
          <>
            <Button variant="outline" onClick={reloadLatest}>
              Discard mine and open the latest
            </Button>
            <Button onClick={saveAsCopy}>Keep mine as a new quotation</Button>
          </>
        }
      />
    </ErrorProvider>
  )
}
