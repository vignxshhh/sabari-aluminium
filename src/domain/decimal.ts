import { Decimal } from 'decimal.js'

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP })

export { Decimal }

const NUMBER = /^\d+(\.\d*)?$|^\.\d+$/

/** Reads typed text. Blank or unfinished input counts as zero. */
export function toDecimal(text: string | null | undefined): Decimal {
  const clean = (text ?? '').trim()
  return NUMBER.test(clean) ? new Decimal(clean) : new Decimal(0)
}

export const money = (value: Decimal) => value.toDecimalPlaces(2)
