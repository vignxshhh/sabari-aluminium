import { Decimal } from './decimal'

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
  'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
]
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function belowHundred(n: number): string {
  if (n < 20) return ONES[n]!
  const ones = ONES[n % 10]
  return ones ? `${TENS[Math.floor(n / 10)]}-${ones}` : TENS[Math.floor(n / 10)]!
}

function wholeInWords(n: number): string {
  if (n === 0) return 'Zero'
  const parts: string[] = []
  // Crores can themselves run past 100, so they are written out in full.
  const crore = Math.floor(n / 1_00_00_000)
  if (crore) parts.push(`${wholeInWords(crore)} Crore`)
  const lakh = Math.floor(n / 1_00_000) % 100
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`)
  const thousand = Math.floor(n / 1000) % 100
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`)
  const hundred = Math.floor(n / 100) % 10
  if (hundred) parts.push(`${ONES[hundred]} Hundred`)
  const rest = n % 100
  if (rest) parts.push(parts.length ? `and ${belowHundred(rest)}` : belowHundred(rest))
  return parts.join(' ')
}

export function amountInWords(value: Decimal.Value): string {
  const amount = new Decimal(value).toDecimalPlaces(2)
  const rupees = amount.floor()
  const paise = amount.minus(rupees).times(100).toNumber()
  const words = `Rupees ${wholeInWords(rupees.toNumber())}`
  return paise ? `${words} and Paise ${belowHundred(paise)} Only` : `${words} Only`
}
