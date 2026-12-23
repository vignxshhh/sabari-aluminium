import { Fragment, type ReactNode } from 'react'
import { Card } from '@/components/ui/layout'
import { amountInWords } from '@/domain/amountInWords'
import type { QuotationResult } from '@/domain/calculations'
import { formatINR, formatNumber } from '@/domain/currency'
import type { Decimal } from '@/domain/decimal'
import { type SummaryLine, totalLines } from '@/domain/totals'
import type { QuotationContent } from '@/domain/types'

/** The figure that matters most, in the same place and style wherever a quotation is open. */
export const TotalPanel = ({ total, children }: { total: Decimal.Value; children?: ReactNode }) => (
  <div className="mt-4 rounded-lg bg-primary px-4 py-3.5 text-primary-foreground">
    <div className="flex items-center justify-between gap-3">
      <p className="text-[13px] text-white/80">Grand total</p>
      {children}
    </div>
    <p data-total className="mt-0.5 text-[26px] leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums">
      {formatINR(total)}
    </p>
    <p className="mt-1.5 text-[13px] leading-snug text-white/80">{amountInWords(total)}</p>
  </div>
)

export function SummaryCard({ content, result, actions }: { content: QuotationContent; result: QuotationResult; actions: ReactNode }) {
  const row = ({ label, value }: SummaryLine) => (
    <div key={label} className="flex justify-between gap-3 py-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  )
  return (
    <Card title="Summary">
      <dl>
        {row({ label: 'Products', value: String(content.groups.length) })}
        {row({ label: 'Total quantity', value: formatNumber(result.totalQuantity) })}
        {row({ label: 'Total sq.ft', value: formatNumber(result.totalArea) })}
      </dl>
      <dl className="mt-3 border-t pt-3">
        {totalLines(content, result).map((line, index) => (
          <Fragment key={index}>{row(line)}</Fragment>
        ))}
        {content.gst.mode === 'none' && row({ label: 'GST', value: 'Not applied' })}
      </dl>
      <TotalPanel total={result.grandTotal} />
      <div className="mt-4 space-y-2">{actions}</div>
    </Card>
  )
}
