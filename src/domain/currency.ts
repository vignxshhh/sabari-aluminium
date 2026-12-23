import { Decimal } from './decimal'

/** 125000 becomes 1,25,000. */
export function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits
  return `${digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${digits.slice(-3)}`
}

function format(value: Decimal.Value, decimals: number): string {
  const amount = new Decimal(value)
  const [whole = '0', fraction] = amount.abs().toFixed(decimals).split('.')
  const text = fraction ? `${groupIndian(whole)}.${fraction}` : groupIndian(whole)
  return amount.isNegative() && !amount.isZero() ? `-${text}` : text
}

/** ₹1,25,000.00 */
export function formatINR(value: Decimal.Value): string {
  const text = format(value, 2)
  return text.startsWith('-') ? `-₹${text.slice(1)}` : `₹${text}`
}

/** ₹39,960 for whole rupees, otherwise ₹39,960.50. Used inside PDF tables. */
export function formatINRShort(value: Decimal.Value): string {
  const text = formatINR(value)
  return text.endsWith('.00') ? text.slice(0, -3) : text
}

/** Up to `maxDecimals` places with no trailing zeros. */
export function formatNumber(value: Decimal.Value, maxDecimals = 3): string {
  const rounded = new Decimal(value).toDecimalPlaces(maxDecimals)
  return format(rounded, rounded.decimalPlaces())
}
