import { type ReactNode, useState } from 'react'
import { cn } from '@/lib/cn'

export interface Column {
  label: string
  /** Read out and shown when pointing at the column. */
  title: string
  value: number
  text: string
}

/** Vertical columns over time. Only the highest is labelled; the others show their value when pointed at. */
export function ColumnChart({ columns, caption }: { columns: Column[]; caption: string }) {
  const [active, setActive] = useState<number>()
  const highest = Math.max(...columns.map((column) => column.value))
  const labelled = active ?? columns.findIndex((column) => column.value === highest && highest > 0)
  return (
    <ul aria-label={caption} className="flex h-52" onMouseLeave={() => setActive(undefined)}>
      {columns.map((column, index) => (
        <li
          key={column.title}
          tabIndex={0}
          aria-label={`${column.title}: ${column.text}`}
          className="flex min-w-0 flex-1 flex-col"
          onMouseEnter={() => setActive(index)}
          onFocus={() => setActive(index)}
          onBlur={() => setActive(undefined)}
          onClick={() => setActive(index)}
        >
          <div className="relative mt-10 flex flex-1 items-end justify-center border-b" aria-hidden>
            <div
              className={cn('w-3/5 max-w-7 rounded-t-[4px] bg-secondary', active !== undefined && active !== index && 'opacity-50')}
              style={{ height: highest ? `${(column.value / highest) * 100}%` : 0, minHeight: column.value ? 3 : 0 }}
            />
            {labelled === index && (
              <span
                className={cn(
                  'pointer-events-none absolute z-10 rounded-md border bg-white px-2 py-1 text-xs whitespace-nowrap shadow-sm',
                  index < 2 ? 'left-0' : index > columns.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                )}
                style={{ bottom: `calc(${highest ? (column.value / highest) * 100 : 0}% + 6px)` }}
              >
                <strong className="tabular-nums">{column.text}</strong> <span className="text-muted">{column.title}</span>
              </span>
            )}
          </div>
          <span className="pt-1.5 text-center text-[11px] text-muted" aria-hidden>
            {column.label}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function BarList({ bars, caption }: { bars: { key: string; label: ReactNode; value: number }[]; caption: string }) {
  const total = bars.reduce((sum, bar) => sum + bar.value, 0)
  const highest = Math.max(1, ...bars.map((bar) => bar.value))
  return (
    <ul aria-label={caption} className="space-y-3">
      {bars.map((bar) => (
        <li key={bar.key} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3">
          <span>{bar.label}</span>
          <span className="h-3" aria-hidden>
            <span className="block h-full rounded-r-[4px] bg-secondary" style={{ width: `${(bar.value / highest) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums">
            {bar.value} <span className="text-xs text-muted">({total ? Math.round((bar.value / total) * 100) : 0}%)</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
