import { describe, expect, it } from 'vitest'
import { calculationCases, caseToContent } from '../../tests/fixtures/quotation'
import { calculateQuotation, calculateRow } from './calculations'
import { newRow } from './factory'

describe('shared calculation cases', () => {
  it.each(calculationCases)('$name', (test) => {
    const result = calculateQuotation(caseToContent(test))
    const actual: Record<string, string> = {
      area: result.totalArea.toFixed(3),
      subtotal: result.subtotal.toFixed(2),
      charges: result.charges.toFixed(2),
      discount: result.discount.toFixed(2),
      taxable: result.taxable.toFixed(2),
      cgst: result.cgst.toFixed(2),
      sgst: result.sgst.toFixed(2),
      igst: result.igst.toFixed(2),
      roundOff: result.roundOff.toFixed(2),
      grandTotal: result.grandTotal.toFixed(2),
    }
    for (const [key, value] of Object.entries(test.expected)) {
      expect(actual[key], key).toBe(value)
    }
  })
})

describe('calculateRow', () => {
  const row = newRow({ widthFt: '4', widthIn: '7', heightFt: '5', heightIn: '0', rate: '100' })

  it('reports when rounding changed a size', () => {
    expect(calculateRow(row, 'sqft', '0').rounded).toBe(false)
    const rounded = calculateRow(row, 'sqft', '6')
    expect(rounded.rounded).toBe(true)
    expect(rounded.widthIn.toString()).toBe('60')
    expect(rounded.heightIn.toString()).toBe('60')
  })

  it('counts blank, negative and unfinished input as zero', () => {
    for (const quantity of ['', '-2', 'abc', '.']) {
      expect(calculateRow({ ...row, quantity }, 'sqft', '0').amount.toFixed(2)).toBe('0.00')
    }
  })
})
