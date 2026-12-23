import { useQuery } from '@tanstack/react-query'
import { ChevronRight, FileText, PackagePlus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CreateQuotationLink, PageHeader } from '@/app/AppLayout'
import { buttonStyles } from '@/components/ui/button'
import { Card, EmptyState, QueryView, Skeleton, STATUS_DOTS } from '@/components/ui/layout'
import { Segmented } from '@/components/ui/segmented'
import { formatINR } from '@/domain/currency'
import { STATUS_LABELS } from '@/domain/options'
import type { QuotationStatus } from '@/domain/types'
import { useIsAdmin } from '@/features/auth/AuthProvider'
import { useQuotationList } from '@/features/quotations/api'
import { QuotationTable } from '@/features/quotations/list/QuotationTable'
import { cn } from '@/lib/cn'
import { supabase, unwrap } from '@/lib/supabase'
import { ColumnChart, ShareBar } from './charts'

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
        <QuickActions className="max-lg:hidden" />
        <CreateQuotationLink />
      </PageHeader>
      <QuickActions className="mb-4 lg:hidden" />
      <QueryView query={stats} loading={<DashboardSkeleton />}>
        {(data) =>
          data.total || data.customers ? (
            <Overview stats={data} />
          ) : (
            <Card>
              <EmptyState icon={FileText} title="Welcome to Sabari Aluminium" action={<CreateQuotationLink />}>
                Create your first quotation. Your totals, charts and recent quotations will appear here.
              </EmptyState>
            </Card>
          )
        }
      </QueryView>
    </>
  )
}

function QuickActions({ className }: { className: string }) {
  const isAdmin = useIsAdmin()
  const style = buttonStyles({ variant: 'outline' })
  return (
    <nav aria-label="Quick actions" className={cn('flex flex-wrap gap-2', className)}>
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

const GRID = 'grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]'

const DashboardSkeleton = () => (
  <div role="status" className={GRID}>
    <span className="sr-only">Loading…</span>
    <Skeleton className="h-[26rem] rounded-xl" />
    <Skeleton className="h-[26rem] rounded-xl" />
  </div>
)

const ORDER: QuotationStatus[] = ['draft', 'sent', 'accepted', 'expired', 'rejected', 'cancelled']

function Overview({ stats }: { stats: Stats }) {
  const [measure, setMeasure] = useState<'value' | 'count'>('value')
  const months = stats.monthly.map(({ month, count, value }) => {
    const date = new Date(`${month}-01T00:00:00Z`)
    const name = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
    const number = `${count} quotation${count === 1 ? '' : 's'}`
    return {
      label: name({ month: 'short' }).slice(0, 3),
      title: name({ month: 'long', year: 'numeric' }),
      ...(measure === 'value'
        ? { value: Number(value), text: formatINR(value), detail: number }
        : { value: count, text: number, detail: `${formatINR(value)} quoted` }),
    }
  })
  return (
    <div className="space-y-5">
      <div className={GRID}>
        <Card className="min-w-0">
          <div className="mb-8 flex flex-wrap items-start justify-between gap-x-10 gap-y-4 pt-1">
            <dl className="flex flex-wrap gap-x-10 gap-y-3">
              <div>
                <dt className="text-muted-foreground">Total quoted value</dt>
                <dd className="mt-0.5 text-[28px] leading-tight font-semibold tracking-tight tabular-nums">{formatINR(stats.totalValue)}</dd>
                <dd className="mt-0.5 text-[13px] text-muted-foreground">Without drafts and cancelled</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Accepted value</dt>
                <dd className="mt-0.5 text-[28px] leading-tight font-semibold tracking-tight tabular-nums">
                  <Link to="/quotations?status=accepted" className="hover:text-brand">
                    {formatINR(stats.acceptedValue)}
                  </Link>
                </dd>
              </div>
            </dl>
            <Segmented
              label="Show per month"
              value={measure}
              onChange={setMeasure}
              options={[
                { value: 'value', label: 'Value' },
                { value: 'count', label: 'Quotations' },
              ]}
            />
          </div>
          <ColumnChart caption={measure === 'value' ? 'Quoted value per month' : 'Quotations per month'} prefix={measure === 'value' ? '₹' : ''} columns={months} />
        </Card>
        <Card className="flex flex-col">
          <div className="mb-5 pt-1">
            <h2 className="text-muted-foreground">Total quotations</h2>
            <p className="mt-0.5 text-[28px] leading-tight font-semibold tracking-tight tabular-nums">{stats.total}</p>
          </div>
          <ShareBar
            caption="Quotations by status"
            shares={ORDER.map((status) => ({ key: status, label: status === 'sent' ? 'Sent, awaiting reply' : STATUS_LABELS[status], value: stats.byStatus[status] ?? 0, color: STATUS_DOTS[status] }))}
            renderRow={(share, percent) => (
              <Link to={`/quotations?status=${share.key}`} className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-muted">
                <span className={cn('size-2.5 rounded-full', share.color)} aria-hidden />
                <span className="flex-1">{share.label}</span>
                <span className="font-semibold tabular-nums">{share.value}</span>
                <span className="w-14 text-right text-[13px] text-muted-foreground tabular-nums">{percent}</span>
              </Link>
            )}
          />
          <Link to="/customers" className="-mx-2 mt-3 flex items-center gap-2 rounded-lg border-t px-2 pt-3.5 pb-1 hover:text-brand">
            <span className="flex-1">Customers</span>
            <span className="font-semibold tabular-nums">{stats.customers}</span>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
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
    <Card
      flush
      title="Recent quotations"
      action={
        <Link to="/quotations" className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'text-brand' })}>
          View all quotations
        </Link>
      }
    >
      <QueryView query={recent}>
        {({ rows }) => (rows.length ? <QuotationTable rows={rows.slice(0, 8)} /> : <EmptyState icon={FileText} title="No quotations yet" />)}
      </QueryView>
    </Card>
  )
}
