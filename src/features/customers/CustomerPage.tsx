import { Archive, ArchiveRestore, FilePlus2, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/app/AppLayout'
import { Button, buttonStyles } from '@/components/ui/button'
import { Card, EmptyState, Pagination, QueryView } from '@/components/ui/layout'
import { formatINR } from '@/domain/currency'
import { QUOTATION_PAGE_SIZE, useQuotationList } from '@/features/quotations/api'
import { QuotationTable } from '@/features/quotations/list/QuotationTable'
import { formatDate } from '@/lib/dates'
import { type CustomerSummary, useCustomer } from './api'
import { CustomerDialog } from './CustomerDialog'
import { useArchive } from './useArchive'

export function CustomerPage() {
  const { id } = useParams()
  const customer = useCustomer(id)
  return (
    <>
      <PageHeader title={customer.data?.customer_name ?? 'Customer'}>
        {customer.data && !customer.data.is_archived && (
          <Link to={`/quotations/new?customer=${id}`} className={buttonStyles()}>
            <FilePlus2 /> <span className="max-sm:sr-only">Create Quotation</span>
          </Link>
        )}
      </PageHeader>
      <QueryView query={customer}>{(data) => <CustomerView key={data.id} customer={data} />}</QueryView>
    </>
  )
}

function CustomerView({ customer }: { customer: CustomerSummary }) {
  const [editing, setEditing] = useState(false)
  const [page, setPage] = useState(1)
  const archive = useArchive()
  const history = useQuotationList({
    search: '', status: '', from: '', to: '', min: '', max: '', archived: false,
    customerId: customer.id, sort: 'quotation_date', ascending: false, page,
  })
  const details = [
    ['Company', customer.company_name],
    ['Mobile', customer.phone],
    ['Alternate mobile', customer.alternate_phone],
    ['Email', customer.email],
    ['Billing address', customer.billing_address],
    ['Site address', customer.site_address === customer.billing_address ? '' : customer.site_address],
    ['City', [customer.city, customer.pincode].filter(Boolean).join(' – ')],
    ['GSTIN', customer.gstin],
    ['Notes', customer.notes],
  ].filter(([, value]) => value)
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[20rem_minmax(0,1fr)]">
      <Card
        title="Details"
        action={
          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil /> Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => archive(customer)}>
              {customer.is_archived ? <ArchiveRestore /> : <Archive />}
              {customer.is_archived ? 'Restore' : 'Archive'}
            </Button>
          </div>
        }
      >
        {customer.is_archived && <p className="mb-3 rounded-lg bg-slate-100 px-3 py-2">This customer is archived.</p>}
        <dl className="space-y-3">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className="wrap-anywhere whitespace-pre-line">{value}</dd>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3 border-t pt-3">
            <div>
              <dt className="text-[13px] text-muted">Total quoted</dt>
              <dd className="font-semibold tabular-nums">{formatINR(customer.quotation_value)}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Last quotation</dt>
              <dd>{formatDate(customer.last_quotation_date) || 'None'}</dd>
            </div>
          </div>
        </dl>
      </Card>
      <section className="min-w-0 rounded-xl border bg-white shadow-xs">
        <h2 className="border-b px-5 py-4 font-semibold">Quotation history</h2>
        <QueryView query={history}>
          {({ rows, total, page: shown }) =>
            rows.length ? (
              <>
                <QuotationTable rows={rows} hideCustomer />
                {total > QUOTATION_PAGE_SIZE && <Pagination page={shown} pageSize={QUOTATION_PAGE_SIZE} total={total} onChange={setPage} />}
              </>
            ) : (
              <EmptyState title="No quotations yet" />
            )
          }
        </QueryView>
      </section>
      {editing && <CustomerDialog customer={customer} onClose={() => setEditing(false)} />}
    </div>
  )
}
