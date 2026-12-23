import type { QuotationResult } from './calculations'
import { formatINR, formatNumber } from './currency'
import { toDecimal } from './decimal'
import type { QuotationContent } from './types'

export interface SummaryLine {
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
