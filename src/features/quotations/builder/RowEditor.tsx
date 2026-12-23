import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react'
import { type KeyboardEvent, memo, type ReactNode } from 'react'
import { NumberInput } from '@/components/NumberInput'
import { Input } from '@/components/ui/form'
import { ActionMenu } from '@/components/ui/menu'
import { calculateRow } from '@/domain/calculations'
import { formatINR, formatNumber } from '@/domain/currency'
import { formatFeetInches, normaliseFeetInches } from '@/domain/measurements'
import { PRICING } from '@/domain/options'
import type { PricingMethod, QuotationRow } from '@/domain/types'
import { cn } from '@/lib/cn'
import { useErrors } from './errors'

export type RowAction = 'duplicate' | 'up' | 'down' | 'delete'

interface RowEditorProps {
  row: QuotationRow
  index: number
  path: string
  method: PricingMethod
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
  sqft: 'md:grid-cols-[1.5rem_9rem_9rem_4rem_6.5rem_1fr_2.25rem]',
  rft: 'md:grid-cols-[1.5rem_9rem_4rem_6.5rem_1fr_2.25rem]',
  piece: 'md:grid-cols-[1.5rem_5rem_7rem_1fr_2.25rem]',
  fixed: 'md:grid-cols-[1.5rem_9rem_1fr_2.25rem]',
}

export const RowEditor = memo(function RowEditor(props: RowEditorProps) {
  const { row, index, path, method, roundingInches, isLast, autoFocus, onChange, onAction, onAddRow } = props
  const errors = useErrors()
  const result = calculateRow(row, method, roundingInches)
  const change = (values: Partial<QuotationRow>) => onChange(row.id, values)
  const serial = index + 1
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
  // Enter moves to the next row, or adds one after the last.
  const onLastFieldKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (isLast) onAddRow()
    else event.currentTarget.closest('li')?.nextElementSibling?.querySelector('input')?.focus()
  }

  return (
    <li className="border-b py-3 last:border-b-0">
      <div className={cn('grid grid-cols-2 items-center gap-x-3 gap-y-2', ROW_GRID[method])}>
        <span className="text-muted max-md:font-medium">
          <span className="md:hidden">Item </span>
          {serial}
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
          <output className="block text-right font-semibold tabular-nums">{formatINR(result.amount)}</output>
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
      <div className="mt-2 grid items-center gap-2 md:grid-cols-[1fr_1fr_auto] md:pl-9">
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
          <p className="text-right text-[13px] text-muted tabular-nums">
            {formatNumber(result.areaPerUnit)} × {row.quantity || 0} = <strong>{formatNumber(result.totalArea)} sq.ft</strong>
          </p>
        )}
        {method === 'rft' && (
          <p className="text-right text-[13px] text-muted tabular-nums">
            <strong>{formatNumber(result.totalLength)} r.ft</strong>
          </p>
        )}
      </div>
      {result.rounded && (
        <p className="mt-1 text-[13px] text-warning md:pl-9">
          Billed as{' '}
          {method === 'sqft'
            ? `${formatFeetInches(result.widthIn)} × ${formatFeetInches(result.heightIn)}`
            : formatFeetInches(result.lengthIn)}{' '}
          after rounding up
        </p>
      )}
      {messages.length > 0 && (
        <p role="alert" className="mt-1 text-[13px] text-danger md:pl-9">
          {messages.join('. ')}
        </p>
      )}
    </li>
  )
})

/** Shows its label on phones only; wider screens use the column headings. */
const Cell = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <span className="mb-1 block text-xs text-muted md:hidden" aria-hidden>
      {label}
    </span>
    {children}
  </div>
)
