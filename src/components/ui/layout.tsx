import { AlertCircle, ChevronLeft, ChevronRight, Inbox, type LucideIcon, Search } from 'lucide-react'
import { type ComponentProps, type ReactNode, useState } from 'react'
import { STATUS_LABELS } from '@/domain/options'
import type { QuotationStatus } from '@/domain/types'
import { cn } from '@/lib/cn'
import { Button } from './button'
import { Input } from './form'

interface CardProps {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
  /** For tables and lists that reach the edges. */
  flush?: boolean
  children: ReactNode
}

export function Card({ title, description, action, className, flush, children }: CardProps) {
  return (
    <section className={cn('surface', className)}>
      {title && (
        <div className={cn('flex min-h-9 items-start justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5', flush && 'pb-3')}>
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight">{title}</h2>
            {description && <p className="mt-0.5 max-w-prose text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {flush ? children : <div className="p-4 sm:px-6 sm:pt-4 sm:pb-6">{children}</div>}
    </section>
  )
}

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn('animate-shimmer rounded-md bg-secondary bg-[linear-gradient(100deg,transparent_35%,rgb(255_255_255/0.75)_50%,transparent_65%)] bg-size-[200%_100%] bg-no-repeat', className)} />
)

/** Grey lines in place of content on its way. They wait a moment, so quick loads do not flicker. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="animate-fade space-y-4 p-4 [animation-delay:150ms] [animation-fill-mode:backwards] sm:p-6">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-5 w-48" />
      {['w-full', 'w-11/12', 'w-full', 'w-10/12', 'w-full', 'w-9/12'].map((width, index) => (
        <Skeleton key={index} className={cn('h-4', width)} />
      ))}
    </div>
  )
}

export function EmptyState({ title, icon: Icon = Inbox, children, action }: { title: string; icon?: LucideIcon; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-16 text-center">
      <span className="mb-2 grid size-12 place-items-center rounded-xl bg-secondary text-muted-foreground">
        <Icon className="size-6" strokeWidth={1.6} aria-hidden />
      </span>
      <p className="text-base font-semibold">{title}</p>
      {children && <p className="max-w-md text-muted-foreground">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-xl bg-danger-soft text-destructive">
        <AlertCircle className="size-6" strokeWidth={1.6} aria-hidden />
      </span>
      <p className="max-w-md">{error.message}</p>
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
export function QueryView<T>({ query, loading, children }: { query: QueryLike<T>; loading?: ReactNode; children: (data: T) => ReactNode }) {
  const [waited] = useState(query.data === undefined)
  if (query.data !== undefined) return <div className={waited ? 'animate-reveal' : undefined}>{children(query.data)}</div>
  if (query.error) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  return loading ?? <Loading />
}

/** The colour of each status in badges and charts. */
export const STATUS_DOTS: Record<QuotationStatus, string> = {
  draft: 'bg-draft',
  sent: 'bg-sent',
  accepted: 'bg-accepted',
  expired: 'bg-expired',
  rejected: 'bg-rejected',
  cancelled: 'bg-cancelled',
}

const Badge = ({ dot, children }: { dot: string; children: ReactNode }) => (
  <span className="inline-flex h-6 items-center gap-1.5 rounded-md border bg-card px-2 text-xs font-medium whitespace-nowrap">
    <span className={cn('size-2 rounded-full', dot)} aria-hidden />
    {children}
  </span>
)

export const StatusBadge = ({ status }: { status: QuotationStatus }) => <Badge dot={STATUS_DOTS[status]}>{STATUS_LABELS[status]}</Badge>

export const ActiveBadge = ({ active, labels = ['Active', 'Inactive'] }: { active: boolean; labels?: [string, string] }) => (
  <Badge dot={active ? 'bg-accepted' : 'bg-cancelled'}>{labels[active ? 0 : 1]}</Badge>
)

/** The first letters of a name, for people without a photo. */
export function Initials({ name }: { name: string }) {
  const words = name.split(/[^\p{L}\p{M}\d]+/u).filter(Boolean)
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-[13px] font-semibold text-primary uppercase">
      {(words[0]?.[0] ?? '?') + (words[1]?.[0] ?? '')}
    </span>
  )
}

export function SearchInput({ className, ...props }: ComponentProps<'input'> & { 'aria-label': string }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden />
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
  <th scope="col" className={cn('border-y bg-muted px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-muted-foreground first:sm:pl-6 last:sm:pr-6', className)} {...props} />
)
export const Td = ({ className, ...props }: ComponentProps<'td'>) => (
  <td className={cn('border-b px-4 py-3 align-middle first:sm:pl-6 last:sm:pr-6', className)} {...props} />
)

export function Pagination({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] text-muted-foreground sm:px-6">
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
