import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react'
import { type KeyboardEvent, memo, type ReactNode } from 'react'
import { Elevation } from '@/components/Elevation'
import { NumberInput } from '@/components/NumberInput'
import { Input } from '@/components/ui/form'
import { ActionMenu } from '@/components/ui/menu'
import { calculateRow } from '@/domain/calculations'
import { formatINR, formatNumber } from '@/domain/currency'
import { formatFeetInches, normaliseFeetInches, toInches } from '@/domain/measurements'
import { PRICING } from '@/domain/options'
import type { ElevationKind } from '@/domain/elevation'
import type { PricingMethod, QuotationRow } from '@/domain/types'
import { cn } from '@/lib/cn'
import { useErrors } from './errors'

export type RowAction = 'duplicate' | 'up' | 'down' | 'delete'

interface RowEditorProps {
  row: QuotationRow
  index: number
  path: string
  method: PricingMethod
  kind: ElevationKind
  track: string
  /** The longest side among this product's rows, in inches. */
  largest: number
  roundingInches: string
  isLast: boolean
  autoFocus: boolean
  onChange: (id: string, change: Partial<QuotationRow>) => void
  onAction: (id: string, action: RowAction) => void
  /** Enter was pressed in the last field of the last row. */
  onAddRow: () => void
}

/** Column widths shared by the heading and the rows on wider screens. */
export const ROW_GRID: Record<PricingMethod, string> = {
  sqft: 'md:grid-cols-[4.5rem_7.75rem_7.75rem_3.75rem_5.25rem_1fr_2.25rem]',
  rft: 'md:grid-cols-[1.5rem_9rem_4rem_6.5rem_1fr_2.25rem]',
  piece: 'md:grid-cols-[1.5rem_5rem_7rem_1fr_2.25rem]',
  fixed: 'md:grid-cols-[1.5rem_9rem_1fr_2.25rem]',
}

export const RowEditor = memo(function RowEditor(props: RowEditorProps) {
  const { row, index, path, method, kind, track, largest, roundingInches, isLast, autoFocus, onChange, onAction, onAddRow } = props
  const errors = useErrors()
  const result = calculateRow(row, method, roundingInches)
  const change = (values: Partial<QuotationRow>) => onChange(row.id, values)
  const serial = index + 1
  const indent = method === 'sqft' ? 'md:pl-[5.25rem]' : 'md:pl-9'
  const messages = [
    ...new Set(Object.entries(errors).filter(([key]) => key.startsWith(`${path}.`)).map(([, message]) => message)),
  ]

  const number = (field: keyof QuotationRow, label: string, extra: Partial<React.ComponentProps<typeof NumberInput>> = {}) => (
    <NumberInput
      aria-label={`${label}, row ${serial}`}
      aria-invalid={Boolean(errors[`${path}.${field}`])}
      className="px-2 text-right"
      value={row[field]}
      onValue={(value) => change({ [field]: value })}
      {...extra}
    />
  )
  const size = (label: 'Width' | 'Height' | 'Length', feet: keyof QuotationRow, inches: keyof QuotationRow, focus = false) => (
    <Cell label={label}>
      <div
        className="flex items-center gap-1"
        onBlur={() => {
          const tidy = normaliseFeetInches(row[feet], row[inches])
          if (tidy.inches !== row[inches]) change({ [feet]: tidy.feet, [inches]: tidy.inches })
        }}
      >
        {number(feet, `${label} feet`, { whole: true, autoFocus: focus, maxLength: 4 })}
        <span aria-hidden>′</span>
        {number(inches, `${label} inches`, { placeholder: '0', maxLength: 6 })}
        <span aria-hidden>″</span>
      </div>
    </Cell>
  )
  const drawing = (box: number) => (
    <Elevation
      kind={kind}
      track={track}
      widthIn={toInches(row.widthFt, row.widthIn).toNumber()}
      heightIn={toInches(row.heightFt, row.heightIn).toNumber()}
      largest={largest}
      box={box}
    />
  )
  // Enter moves to the next row, or adds one after the last.
  const onLastFieldKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (isLast) onAddRow()
    else event.currentTarget.closest('li')?.nextElementSibling?.querySelector('input')?.focus()
  }

  return (
    <li className="relative border-b px-2 py-3.5 last:border-b-0">
      {method === 'sqft' && <div className="absolute top-3.5 left-2 hidden h-[72px] w-16 items-center justify-center md:flex">{drawing(60)}</div>}
      <div className={cn('grid grid-cols-2 items-center gap-x-3 gap-y-2', ROW_GRID[method])}>
        <span className="text-muted-foreground max-md:font-medium">
          <span className="flex min-h-9 items-center gap-3 md:hidden">
            Item {serial}
            {method === 'sqft' && drawing(36)}
          </span>
          <span className={cn('max-md:hidden', method === 'sqft' && 'sr-only')}>{serial}</span>
        </span>
        {method === 'sqft' && (
          <>
            {size('Width', 'widthFt', 'widthIn', autoFocus)}
            {size('Height', 'heightFt', 'heightIn')}
          </>
        )}
        {method === 'rft' && size('Length', 'lengthFt', 'lengthIn', autoFocus)}
        {method === 'fixed' ? (
          <Cell label="Amount (₹)">{number('fixedAmount', 'Amount', { onKeyDown: onLastFieldKey, autoFocus })}</Cell>
        ) : (
          <>
            <Cell label="Nos.">{number('quantity', 'Quantity', { whole: true, maxLength: 6, autoFocus: autoFocus && method === 'piece' })}</Cell>
            <Cell label={`Rate (₹ ${PRICING[method].unit})`}>{number('rate', `Rate ${PRICING[method].unit}`, { onKeyDown: onLastFieldKey })}</Cell>
          </>
        )}
        <Cell label="Amount">
          <output className="block text-right text-base font-semibold tabular-nums max-md:flex max-md:h-10 max-md:items-center max-md:justify-end md:text-sm">{formatINR(result.amount)}</output>
        </Cell>
        <div className="max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end">
          <ActionMenu
            label={`Actions for row ${serial}`}
            items={[
              { label: 'Duplicate', icon: <Copy />, onSelect: () => onAction(row.id, 'duplicate') },
              { label: 'Move up', icon: <ArrowUp />, disabled: index === 0, onSelect: () => onAction(row.id, 'up') },
              { label: 'Move down', icon: <ArrowDown />, disabled: isLast, onSelect: () => onAction(row.id, 'down') },
              { label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => onAction(row.id, 'delete') },
            ]}
          />
        </div>
      </div>
      <div className={cn('mt-2 grid items-center gap-2 md:grid-cols-[1fr_1fr_auto]', indent)}>
        <Input
          aria-label={`Location, row ${serial}`}
          placeholder="Location or room (optional)"
          className="h-8 md:text-[13px]"
          value={row.location}
          onChange={(event) => change({ location: event.target.value })}
        />
        <Input
          aria-label={`Remarks, row ${serial}`}
          placeholder="Remarks (optional)"
          className="h-8 md:text-[13px]"
          value={row.remarks}
          onChange={(event) => change({ remarks: event.target.value })}
        />
        {method === 'sqft' && (
          <p className="text-right text-[13px] text-muted-foreground tabular-nums">
            {formatNumber(result.areaPerUnit)} × {row.quantity || 0} = <strong>{formatNumber(result.totalArea)} sq.ft</strong>
          </p>
        )}
        {method === 'rft' && (
          <p className="text-right text-[13px] text-muted-foreground tabular-nums">
            <strong>{formatNumber(result.totalLength)} r.ft</strong>
          </p>
        )}
      </div>
      {result.rounded && (
        <p className={cn('mt-1 text-[13px] text-warning', indent)}>
          Billed as{' '}
          {method === 'sqft'
            ? `${formatFeetInches(result.widthIn)} × ${formatFeetInches(result.heightIn)}`
            : formatFeetInches(result.lengthIn)}{' '}
          after rounding up
        </p>
      )}
      {messages.length > 0 && (
        <p role="alert" className={cn('mt-1 text-[13px] text-destructive', indent)}>
          {messages.join('. ')}
        </p>
      )}
    </li>
  )
})

/** Shows its label on phones only; wider screens use the column headings. */
const Cell = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <span className="mb-1 block text-xs text-muted-foreground md:hidden" aria-hidden>
      {label}
    </span>
    {children}
  </div>
)
