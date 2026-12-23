import { type ReactNode, useState } from 'react'
import { cn } from '@/lib/cn'
import { scaleFor, shortNumber } from './scale'

export interface Column {
  label: string
  /** The full month, read out and shown when pointing at the column. */
  title: string
  value: number
  text: string
  /** A second line shown when pointing at the column. */
  detail?: string
}

/** Vertical columns over time, against a scale. The highest is labelled; the rest show their value when pointed at. */
export function ColumnChart({ columns, caption, prefix = '' }: { columns: Column[]; caption: string; prefix?: string }) {
  const [active, setActive] = useState<number>()
  const highest = Math.max(0, ...columns.map((column) => column.value))
  const ticks = scaleFor(highest)
  const top = ticks.at(-1)!
  const peak = columns.findIndex((column) => column.value === highest && highest > 0)
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <div className="relative h-60 w-11 text-right text-xs text-muted-foreground tabular-nums" aria-hidden>
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(tick / top) * 100}%` }}>
            {prefix + shortNumber(tick)}
          </span>
        ))}
      </div>
      <div className="relative h-60">
        {ticks.map((tick) => (
          <span key={tick} className={cn('absolute inset-x-0 border-t', tick === 0 && 'border-input')} style={{ bottom: `${(tick / top) * 100}%` }} aria-hidden />
        ))}
        <ul aria-label={caption} className="relative flex h-full" onMouseLeave={() => setActive(undefined)}>
          {columns.map((column, index) => {
            const height = `${(column.value / top) * 100}%`
            const edge = index < 2 ? 'left-0' : index > columns.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'
            return (
              <li
                key={column.title}
                tabIndex={0}
                aria-label={`${column.title}: ${column.text}`}
                className={cn('relative flex min-w-0 flex-1 items-end justify-center rounded-sm transition-colors', active === index && 'bg-secondary/70')}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(undefined)}
                onClick={() => setActive(index)}
              >
                <div
                  aria-hidden
                  className="w-3/5 max-w-6 rounded-t-[4px] bg-brand transition-[height] duration-300 ease-out"
                  style={{ height, minHeight: column.value ? 3 : 0 }}
                />
                {active === undefined && peak === index && (
                  <span aria-hidden className={cn('pointer-events-none absolute pb-1.5 text-xs font-semibold whitespace-nowrap tabular-nums', index > columns.length - 3 ? 'right-1' : edge)} style={{ bottom: height }}>
                    {prefix + shortNumber(column.value)}
                  </span>
                )}
                {active === index && (
                  <span
                    aria-hidden
                    className={cn('pointer-events-none absolute z-10 mb-2 animate-fade rounded-lg border bg-popover px-3 py-2 text-[13px] whitespace-nowrap shadow-popover', edge)}
                    style={{ bottom: `min(${height}, 70%)` }}
                  >
                    <span className="block text-xs text-muted-foreground">{column.title}</span>
                    <strong className="block font-semibold tabular-nums">{column.text}</strong>
                    {column.detail && <span className="block text-muted-foreground tabular-nums">{column.detail}</span>}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      <span />
      <div className="flex pt-2" aria-hidden>
        {columns.map((column) => (
          <span key={column.title} className="min-w-0 flex-1 text-center text-xs text-muted-foreground max-sm:text-[10px]">
            {column.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export interface Share {
  key: string
  label: string
  value: number
  color: string
}

/** One bar split by share. The list below it names every part and gives its number. */
export function ShareBar({ shares, caption, renderRow }: { shares: Share[]; caption: string; renderRow: (share: Share, percent: string) => ReactNode }) {
  const total = shares.reduce((sum, share) => sum + share.value, 0)
  const percent = (value: number) => {
    const exact = total ? (value / total) * 100 : 0
    return exact > 0 && exact < 1 ? 'under 1%' : `${Math.round(exact)}%`
  }
  return (
    <>
      <div className="flex h-2.5 gap-0.5" aria-hidden>
        {total === 0 && <span className="flex-1 rounded-full bg-secondary" />}
        {shares.map((share) => share.value > 0 && <span key={share.key} className={cn('min-w-1.5 first:rounded-l-full last:rounded-r-full', share.color)} style={{ flexGrow: share.value, flexBasis: 0 }} />)}
      </div>
      <ul aria-label={caption} className="mt-4">
        {shares.map((share) => (
          <li key={share.key}>{renderRow(share, percent(share.value))}</li>
        ))}
      </ul>
    </>
  )
}
