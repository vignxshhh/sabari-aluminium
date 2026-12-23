import { newCharge, newGroup, newQuotation, newRow } from '@/domain/factory'
import type { QuotationContent, QuotationGroup, QuotationRow } from '@/domain/types'
import cases from './calculations.json'

export interface CalculationCase {
  name: string
  groups: { pricingMethod: string; rows: Partial<QuotationRow>[] }[]
  charges?: { name: string; amount: string; taxable: boolean }[]
  discount?: { type: string; value: string }
  gst?: { mode: string; rate: string }
  roundOff?: boolean
  roundingInches?: string
  expected: Record<string, string>
}

export const calculationCases = cases as unknown as CalculationCase[]

/** Expands a short test case into a complete quotation. */
export function caseToContent(test: CalculationCase): QuotationContent {
  const base = newQuotation({ quotationDate: '2026-12-20' })
  return {
    ...base,
    customer: { ...base.customer, name: 'Test Customer' },
    groups: test.groups.map((group) =>
      newGroup({
        productName: 'Test product',
        pricingMethod: group.pricingMethod as QuotationGroup['pricingMethod'],
        rows: group.rows.map((row) => newRow(row)),
      }),
    ),
    charges: (test.charges ?? []).map((charge) => newCharge(charge)),
    discount: (test.discount as QuotationContent['discount']) ?? base.discount,
    gst: (test.gst as QuotationContent['gst']) ?? base.gst,
    roundOff: test.roundOff ?? false,
    roundingInches: test.roundingInches ?? '0',
  }
}

/** The owner's handwritten quotation of 20/12/2026. */
export function sampleQuotation(): QuotationContent {
  const content = caseToContent(calculationCases[0]!)
  content.customer.name = 'Brigade Xanadu Bonito'
  content.customer.billingAddress = 'F-222, Chinna Nolambur, Chennai – 37'
  content.groups[0]!.productName = 'Aluminium Sliding Window'
  content.groups[0]!.specifications = {
    finish: 'Powder coating',
    colour: 'White',
    track: 'Two track',
    sections: ['Shutter section', 'Plain section', 'Interlock section'],
    glassType: 'Plain glass',
    glassThickness: '',
    accessories: ['Wheel', 'Guide', 'Lock', 'Handle', 'Rubber', 'Clip'],
    boxSize: '2 × 1',
  }
  return content
}
