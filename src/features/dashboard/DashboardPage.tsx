import { useQuery } from '@tanstack/react-query'
import { Files, PackagePlus, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CreateQuotationLink, PageHeader } from '@/app/AppLayout'
import { buttonStyles } from '@/components/ui/button'
import { Card, EmptyState, QueryView, StatusBadge } from '@/components/ui/layout'
import { formatINR } from '@/domain/currency'
import { STATUS_LABELS } from '@/domain/options'
import type { QuotationStatus } from '@/domain/types'
import { useIsAdmin } from '@/features/auth/AuthProvider'
import { useQuotationList } from '@/features/quotations/api'
import { QuotationTable } from '@/features/quotations/list/QuotationTable'
import { supabase, unwrap } from '@/lib/supabase'
import { BarList, ColumnChart } from './charts'

interface Stats {
  total: number
  byStatus: Partial<Record<QuotationStatus, number>>
  totalValue: string
  acceptedValue: string
  customers: number
  monthly: { month: string; count: number; value: string }[]
}

const useStats = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => unwrap<Stats>(supabase.rpc('dashboard_stats')) })

export function DashboardPage() {
  const stats = useStats()
  return (
    <>
      <PageHeader title="Dashboard">
        <CreateQuotationLink />
      </PageHeader>
      <QuickActions />
      <QueryView query={stats}>
        {(data) =>
          data.total || data.customers ? (
            <Overview stats={data} />
          ) : (
            <Card>
              <EmptyState title="Welcome to Sabari Aluminium" action={<CreateQuotationLink />}>
                Create your first quotation. Your totals, charts and recent quotations will appear here.
              </EmptyState>
            </Card>
          )
        }
      </QueryView>
    </>
  )
}

function QuickActions() {
  const isAdmin = useIsAdmin()
  const style = buttonStyles({ variant: 'outline' })
  return (
    <nav aria-label="Quick actions" className="mb-5 flex flex-wrap gap-2">
      <Link to="/quotations" className={style}>
        <Files /> View all quotations
      </Link>
      <Link to="/customers?add=1" className={style}>
        <UserPlus /> Add customer
      </Link>
      {isAdmin && (
        <Link to="/products?add=1" className={style}>
          <PackagePlus /> Add product
        </Link>
      )}
    </nav>
  )
}

function Overview({ stats }: { stats: Stats }) {
  const { byStatus } = stats
  const cards = [
    { label: 'Total quotations', value: stats.total, to: '/quotations' },
    { label: 'Draft', value: byStatus.draft ?? 0, to: '/quotations?status=draft' },
    { label: 'Sent, awaiting reply', value: byStatus.sent ?? 0, to: '/quotations?status=sent' },
    { label: 'Accepted', value: byStatus.accepted ?? 0, to: '/quotations?status=accepted' },
    { label: 'Rejected', value: byStatus.rejected ?? 0, to: '/quotations?status=rejected' },
    { label: 'Total quoted value', value: formatINR(stats.totalValue), to: '/quotations', hint: 'Without drafts and cancelled' },
    { label: 'Accepted value', value: formatINR(stats.acceptedValue), to: '/quotations?status=accepted' },
    { label: 'Customers', value: stats.customers, to: '/customers' },
  ]
  const months = stats.monthly.map(({ month, count, value }) => {
    const date = new Date(`${month}-01T00:00:00Z`)
    const name = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
    return { label: name({ month: 'short' }), title: name({ month: 'long', year: 'numeric' }), count, value }
  })
  return (
    <div className="space-y-5">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <li key={card.label}>
            <Link to={card.to} className="block h-full rounded-xl border bg-white p-4 shadow-xs hover:border-secondary">
              <span className="block text-[13px] text-muted">{card.label}</span>
              <span className="mt-1 block text-[15px] font-bold wrap-anywhere text-primary tabular-nums sm:text-xl">{card.value}</span>
              {card.hint && <span className="block text-xs text-muted">{card.hint}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        <Card title="Quotations per month">
          <ColumnChart caption="Quotations per month" columns={months.map((month) => ({ ...month, value: month.count, text: String(month.count) }))} />
        </Card>
        <Card title="Quoted value per month">
          <ColumnChart
            caption="Quoted value per month, without drafts and cancelled"
            columns={months.map((month) => ({ ...month, value: Number(month.value), text: formatINR(month.value) }))}
          />
        </Card>
        <Card title="Quotations by status" className="lg:max-2xl:col-span-2">
          <BarList
            caption="Quotations by status"
            bars={(Object.keys(STATUS_LABELS) as QuotationStatus[]).map((status) => ({
              key: status,
              label: <StatusBadge status={status} />,
              value: byStatus[status] ?? 0,
            }))}
          />
        </Card>
      </div>
      <Recent />
    </div>
  )
}

function Recent() {
  const recent = useQuotationList({
    search: '', status: '', from: '', to: '', min: '', max: '', archived: false, sort: 'updated_at', ascending: false, page: 1,
  })
  return (
    <section className="rounded-xl border bg-white shadow-xs">
      <h2 className="border-b px-5 py-4 font-semibold">Recent quotations</h2>
      <QueryView query={recent}>
        {({ rows }) => (rows.length ? <QuotationTable rows={rows.slice(0, 8)} /> : <EmptyState title="No quotations yet" />)}
      </QueryView>
    </section>
  )
}
