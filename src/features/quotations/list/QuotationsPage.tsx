import { useMemo } from 'react'
import { CreateQuotationLink, PageHeader } from '@/app/AppLayout'
import { NumberInput } from '@/components/NumberInput'
import { Button } from '@/components/ui/button'
import { Disclosure } from '@/components/ui/disclosure'
import { Checkbox, Field, Input, Select } from '@/components/ui/form'
import { EmptyState, Pagination, QueryView, SearchInput } from '@/components/ui/layout'
import { STATUS_LABELS } from '@/domain/options'
import type { QuotationStatus } from '@/domain/types'
import { useDebounced } from '@/lib/useDebounced'
import { useUrlFilters } from '@/lib/useUrlFilters'
import { QUOTATION_PAGE_SIZE, type QuotationFilters, type SortColumn, useQuotationList } from '../api'
import { QuotationTable } from './QuotationTable'

const SORT_COLUMNS: SortColumn[] = ['quotation_number', 'customer_name', 'quotation_date', 'grand_total', 'updated_at']
const FILTERS = ['q', 'status', 'from', 'to', 'min', 'max', 'archived']
const amount = (text: string | null) => (text && Number.isFinite(Number(text)) ? text : '')
const date = (text: string | null) => (text && /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '')

/** The page address holds the filters, so Back, refresh and bookmarks work. */
function readFilters(params: URLSearchParams): QuotationFilters {
  const status = params.get('status') as QuotationStatus
  const sort = params.get('sort') as SortColumn
  return {
    search: params.get('q') ?? '',
    status: status in STATUS_LABELS ? status : '',
    from: date(params.get('from')),
    to: date(params.get('to')),
    min: amount(params.get('min')),
    max: amount(params.get('max')),
    archived: params.get('archived') === '1',
    sort: SORT_COLUMNS.includes(sort) ? sort : 'updated_at',
    ascending: params.get('dir') === 'asc',
    page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1),
  }
}

export function QuotationsPage() {
  const [params, set] = useUrlFilters()
  const filters = useMemo(() => readFilters(params), [params])
  const list = useQuotationList(useDebounced(filters))
  const filtered = FILTERS.some((name) => params.get(name))

  return (
    <>
      <PageHeader title="All Quotations">
        <CreateQuotationLink />
      </PageHeader>
      <section className="rounded-xl border bg-white shadow-xs">
        <div className="space-y-3 border-b p-4">
          <div className="flex flex-wrap gap-3">
            <SearchInput
              aria-label="Search quotations"
              placeholder="Search number, customer or project"
              className="min-w-56 flex-1"
              value={params.get('q') ?? ''}
              onChange={(event) => set({ q: event.target.value })}
            />
            <Select aria-label="Status" className="w-40" value={filters.status} onChange={(event) => set({ status: event.target.value })}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <Disclosure
            openWhen={Boolean(filters.from || filters.to || params.get('min') || params.get('max') || filters.archived)}
            summary="More filters"
          >
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Field label="From date">
                {(props) => (
                  <Input
                    {...props}
                    type="date"
                    max={filters.to || undefined}
                    value={filters.from}
                    onChange={(event) => set({ from: event.target.value })}
                  />
                )}
              </Field>
              <Field label="To date">
                {(props) => (
                  <Input
                    {...props}
                    type="date"
                    min={filters.from || undefined}
                    value={filters.to}
                    onChange={(event) => set({ to: event.target.value })}
                  />
                )}
              </Field>
              <Field label="Minimum amount">
                {(props) => <NumberInput {...props} value={params.get('min') ?? ''} onValue={(min) => set({ min })} />}
              </Field>
              <Field label="Maximum amount">
                {(props) => <NumberInput {...props} value={params.get('max') ?? ''} onValue={(max) => set({ max })} />}
              </Field>
            </div>
            <Checkbox
              className="mt-3"
              label="Show archived quotations"
              checked={filters.archived}
              onChange={(event) => set({ archived: event.target.checked ? '1' : '' })}
            />
          </Disclosure>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={() => set(Object.fromEntries(FILTERS.map((name) => [name, ''])))}>
              Clear filters
            </Button>
          )}
        </div>
        <QueryView query={list}>
          {({ rows, total, page }) =>
            rows.length ? (
              <>
                <QuotationTable
                  rows={rows}
                  sorting={{
                    column: filters.sort,
                    ascending: filters.ascending,
                    onSort: (column) => set({ sort: column, dir: column === filters.sort && !filters.ascending ? 'asc' : '' }),
                  }}
                />
                <Pagination page={page} pageSize={QUOTATION_PAGE_SIZE} total={total} onChange={(next) => set({ page: String(next) })} />
              </>
            ) : filtered ? (
              <EmptyState title="No quotations match">Try a different search or clear the filters.</EmptyState>
            ) : (
              <EmptyState title="No quotations yet" action={<CreateQuotationLink />}>
                Your quotations will be listed here.
              </EmptyState>
            )
          }
        </QueryView>
      </section>
    </>
  )
}
