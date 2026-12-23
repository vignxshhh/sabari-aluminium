/**
 * The only place in the app where quotation money is calculated.
 * The database function `calculate_quotation` applies the same rules, and both are
 * tested with tests/fixtures/calculations.json. See docs/06-business-rules.md.
 */
import { Decimal, money, toDecimal } from './decimal'
import { billableInches, toInches } from './measurements'
import type { PricingMethod, QuotationContent, QuotationRow } from './types'

const ZERO = new Decimal(0)
const sum = (values: Decimal[]) => values.reduce((total, value) => total.plus(value), ZERO)

export interface RowResult {
  /** Billable sizes, after any rounding, in inches. */
  widthIn: Decimal
  heightIn: Decimal
  lengthIn: Decimal
  /** True when rounding made a billable size differ from the entered one. */
  rounded: boolean
  areaPerUnit: Decimal
  totalArea: Decimal
  /** Running feet for the whole row. */
  totalLength: Decimal
  amount: Decimal
}

export function calculateRow(
  row: QuotationRow,
  method: PricingMethod,
  roundingInches: string,
): RowResult {
  const step = toDecimal(roundingInches)
  const quantity = toDecimal(row.quantity)
  const rate = toDecimal(row.rate)
  const result: RowResult = {
    widthIn: ZERO,
    heightIn: ZERO,
    lengthIn: ZERO,
    rounded: false,
    areaPerUnit: ZERO,
    totalArea: ZERO,
    totalLength: ZERO,
    amount: ZERO,
  }

  // Divide only at the end so sizes such as 4 ft 7 in are never rounded midway.
  switch (method) {
    case 'sqft': {
      const width = toInches(row.widthFt, row.widthIn)
      const height = toInches(row.heightFt, row.heightIn)
      result.widthIn = billableInches(width, step)
      result.heightIn = billableInches(height, step)
      result.rounded = !result.widthIn.eq(width) || !result.heightIn.eq(height)
      const squareInches = result.widthIn.times(result.heightIn)
      result.areaPerUnit = squareInches.div(144)
      result.totalArea = squareInches.times(quantity).div(144)
      result.amount = money(squareInches.times(quantity).times(rate).div(144))
      break
    }
    case 'rft': {
      const length = toInches(row.lengthFt, row.lengthIn)
      result.lengthIn = billableInches(length, step)
      result.rounded = !result.lengthIn.eq(length)
      result.totalLength = result.lengthIn.times(quantity).div(12)
      result.amount = money(result.lengthIn.times(quantity).times(rate).div(12))
      break
    }
    case 'piece':
      result.amount = money(quantity.times(rate))
      break
    case 'fixed':
      result.amount = money(toDecimal(row.fixedAmount))
      break
  }
  return result
}

export interface GroupResult {
  rows: RowResult[]
  subtotal: Decimal
  totalArea: Decimal
}

export interface QuotationResult {
  groups: GroupResult[]
  totalQuantity: Decimal
  totalArea: Decimal
  subtotal: Decimal
  charges: Decimal
  /** Subtotal plus charges: the most a discount can remove. */
  base: Decimal
  discount: Decimal
  taxable: Decimal
  cgst: Decimal
  sgst: Decimal
  igst: Decimal
  tax: Decimal
  roundOff: Decimal
  grandTotal: Decimal
}

export type CalculationInput = Pick<
  QuotationContent,
  'groups' | 'charges' | 'discount' | 'gst' | 'roundOff' | 'roundingInches'
>

export function calculateQuotation(input: CalculationInput): QuotationResult {
  const groups = input.groups.map((group): GroupResult => {
    const rows = group.rows.map((row) =>
      calculateRow(row, group.pricingMethod, input.roundingInches),
    )
    return {
      rows,
      subtotal: sum(rows.map((row) => row.amount)),
      totalArea: sum(rows.map((row) => row.totalArea)),
    }
  })
  const totalQuantity = sum(
    input.groups
      .filter((group) => group.pricingMethod !== 'fixed')
      .flatMap((group) => group.rows.map((row) => toDecimal(row.quantity))),
  )

  const subtotal = sum(groups.map((group) => group.subtotal))
  const chargeAmount = (charge: { amount: string }) => money(toDecimal(charge.amount))
  const charges = sum(input.charges.map(chargeAmount))
  const base = subtotal.plus(charges)

  const discountValue = toDecimal(input.discount.value)
  const requested =
    input.discount.type === 'percent'
      ? money(base.times(discountValue).div(100))
      : input.discount.type === 'fixed'
        ? money(discountValue)
        : ZERO
  const discount = Decimal.min(requested, base)

  // Share the discount between taxable and non-taxable amounts in proportion.
  let taxable = ZERO
  if (input.gst.mode !== 'none' && base.gt(0)) {
    const taxableBase = subtotal.plus(
      sum(input.charges.filter((charge) => charge.taxable).map(chargeAmount)),
    )
    taxable = taxableBase.minus(money(discount.times(taxableBase).div(base)))
  }
  const rate = toDecimal(input.gst.rate)
  const half = input.gst.mode === 'cgst_sgst' ? money(taxable.times(rate).div(200)) : ZERO
  const igst = input.gst.mode === 'igst' ? money(taxable.times(rate).div(100)) : ZERO
  const tax = half.times(2).plus(igst)

  const total = base.minus(discount).plus(tax)
  const roundOff = input.roundOff ? total.toDecimalPlaces(0).minus(total) : ZERO

  return {
    groups,
    totalQuantity,
    totalArea: sum(groups.map((group) => group.totalArea)),
    subtotal,
    charges,
    base,
    discount,
    taxable,
    cgst: half,
    sgst: half,
    igst,
    tax,
    roundOff,
    grandTotal: total.plus(roundOff),
  }
}
