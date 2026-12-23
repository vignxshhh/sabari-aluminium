import { Decimal, toDecimal } from './decimal'

export function toInches(feet: string, inches: string): Decimal {
  return toDecimal(feet).times(12).plus(toDecimal(inches))
}

/** Rounds up to the next multiple of `step` inches. A step of 0 keeps the exact size. */
export function billableInches(actual: Decimal, step: Decimal): Decimal {
  return step.gt(0) ? actual.div(step).ceil().times(step) : actual
}

/** Turns 4 ft 14 in into 5 ft 2 in. Leaves blank or partial input alone. */
export function normaliseFeetInches(feet: string, inches: string) {
  if (toDecimal(inches).lt(12)) return { feet, inches }
  const total = toInches(feet, inches)
  return { feet: total.div(12).floor().toString(), inches: total.mod(12).toString() }
}

/** 108 inches becomes 9′-0″. */
export function formatFeetInches(totalInches: Decimal | string): string {
  const total = new Decimal(totalInches)
  return `${total.div(12).floor()}′-${total.mod(12).toDecimalPlaces(3)}″`
}
