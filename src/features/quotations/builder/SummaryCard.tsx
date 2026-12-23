import { Fragment, type ReactNode } from 'react'
import { Card } from '@/components/ui/layout'
import { amountInWords } from '@/domain/amountInWords'
import type { QuotationResult } from '@/domain/calculations'
import { formatINR, formatNumber } from '@/domain/currency'
import { type SummaryLine, totalLines } from '@/domain/totals'
import type { QuotationContent } from '@/domain/types'

export function SummaryCard({ content, result, actions }: { content: QuotationContent; result: QuotationResult; actions: ReactNode }) {
  const row = ({ label, value }: SummaryLine) => (
    <div key={label} className="flex justify-between gap-3 py-1">
      <dt className="text-muted">{label}</dt>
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
      <dl className="mt-2 border-t pt-2">
        {totalLines(content, result).map((line, index) => (
          <Fragment key={index}>{row(line)}</Fragment>
        ))}
        {content.gst.mode === 'none' && row({ label: 'GST', value: 'Not applied' })}
        <div className="mt-2 flex items-baseline justify-between gap-3 border-t pt-3">
          <dt className="font-semibold">Grand total</dt>
          <dd className="text-xl font-bold text-primary tabular-nums">{formatINR(result.grandTotal)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[13px] text-muted">{amountInWords(result.grandTotal)}</p>
      <div className="mt-4 space-y-2">{actions}</div>
    </Card>
  )
}
