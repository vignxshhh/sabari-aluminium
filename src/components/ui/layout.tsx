import { AlertCircle, ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { STATUS_LABELS } from '@/domain/options'
import type { QuotationStatus } from '@/domain/types'
import { cn } from '@/lib/cn'
import { Button } from './button'
import { Input } from './form'

export function Card({ title, action, className, children }: { title?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn('rounded-xl border bg-white shadow-xs', className)}>
      {title && (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b px-4 py-2 sm:px-5">
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-muted">
      <Loader2 className="size-5 animate-spin" aria-hidden /> {label}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-md text-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-14 text-center">
      <AlertCircle className="size-6 text-danger" aria-hidden />
      <p>{error.message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

interface QueryLike<T> {
  data: T | undefined
  error: Error | null
  refetch: () => unknown
}

/** Shows loading and error states, then renders the data. */
export function QueryView<T>({ query, children }: { query: QueryLike<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data)
  if (query.error) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  return <Loading />
}

const STATUS_STYLES: Record<QuotationStatus, string> = {
  draft: 'bg-slate-100 text-slate-700',
  sent: 'bg-sky-100 text-sky-800',
  accepted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  expired: 'bg-amber-100 text-amber-900',
  cancelled: 'bg-slate-200 text-slate-600',
}

export function StatusBadge({ status }: { status: QuotationStatus }) {
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_STYLES[status])}>
      {STATUS_LABELS[status]}
    </span>
  )
}

export function ActiveBadge({ active, labels = ['Active', 'Inactive'] }: { active: boolean; labels?: [string, string] }) {
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', active ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600')}>
      {labels[active ? 0 : 1]}
    </span>
  )
}

export function SearchInput({ className, ...props }: ComponentProps<'input'> & { 'aria-label': string }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" aria-hidden />
      <Input type="search" className="pl-9" {...props} />
    </div>
  )
}

export const Table = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
    <table className="w-full text-left">{children}</table>
  </div>
)
export const Th = ({ className, ...props }: ComponentProps<'th'>) => (
  <th scope="col" className={cn('border-b bg-slate-50 px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-muted', className)} {...props} />
)
export const Td = ({ className, ...props }: ComponentProps<'td'>) => (
  <td className={cn('border-b px-4 py-2.5 align-middle', className)} {...props} />
)

export function Pagination({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 px-4 py-3 text-muted">
      <span>
        {total === 0 ? 'No results' : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}`}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft />
        </Button>
        <span>
          Page {page} of {pages}
        </span>
        <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
