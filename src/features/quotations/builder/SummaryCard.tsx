import type { ReactNode } from 'react'
import { Card } from '@/components/ui/layout'
import { amountInWords } from '@/domain/amountInWords'
import type { QuotationResult } from '@/domain/calculations'
import { formatINR, formatNumber } from '@/domain/currency'
import { toDecimal } from '@/domain/decimal'
import type { QuotationContent } from '@/domain/types'

interface SummaryLine {
  label: string
  value: string
}

/** The money lines that apply to a quotation, in order. The PDF uses the same list. */
export function totalLines(content: QuotationContent, result: QuotationResult): SummaryLine[] {
  const { gst, discount } = content
  const half = formatNumber(toDecimal(gst.rate).div(2))
  const lines: (SummaryLine | false)[] = [
    { label: 'Subtotal', value: formatINR(result.subtotal) },
    ...content.charges.map((charge) => ({ label: charge.name || 'Other charge', value: formatINR(toDecimal(charge.amount)) })),
    result.discount.gt(0) && {
      label: discount.type === 'percent' ? `Discount (${formatNumber(toDecimal(discount.value))}%)` : 'Discount',
      value: formatINR(result.discount.neg()),
    },
    gst.mode !== 'none' && { label: 'Taxable value', value: formatINR(result.taxable) },
    gst.mode === 'cgst_sgst' && { label: `CGST (${half}%)`, value: formatINR(result.cgst) },
    gst.mode === 'cgst_sgst' && { label: `SGST (${half}%)`, value: formatINR(result.sgst) },
    gst.mode === 'igst' && { label: `IGST (${formatNumber(toDecimal(gst.rate))}%)`, value: formatINR(result.igst) },
    !result.roundOff.isZero() && { label: 'Round-off', value: formatINR(result.roundOff) },
  ]
  return lines.filter((line) => !!line)
}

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
        <div className="my-2 border-t" />
        {totalLines(content, result).map((line, index) => (
          <div key={index}>{row(line)}</div>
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
