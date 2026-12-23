import { describe, expect, it } from 'vitest'
import { addDays, formatDate, todayInIndia } from '@/lib/dates'
import { sampleQuotation } from '../../tests/fixtures/quotation'
import { amountInWords } from './amountInWords'
import { formatINR, formatINRShort, formatNumber } from './currency'
import { buildDescription } from './description'
import { emptySpecifications } from './factory'
import { formatFeetInches, normaliseFeetInches } from './measurements'
import type { QuotationContent } from './types'
import { isPhone, normalisePhone, quotationCompleteSchema, quotationDraftSchema } from './validation'

describe('amount in words', () => {
  it.each([
    ['0', 'Rupees Zero Only'],
    ['5', 'Rupees Five Only'],
    ['100', 'Rupees One Hundred Only'],
    ['1005', 'Rupees One Thousand and Five Only'],
    ['39960', 'Rupees Thirty-Nine Thousand Nine Hundred and Sixty Only'],
    ['125000', 'Rupees One Lakh Twenty-Five Thousand Only'],
    ['10000000', 'Rupees One Crore Only'],
    ['1234567890.05', 'Rupees One Hundred and Twenty-Three Crore Forty-Five Lakh Sixty-Seven Thousand Eight Hundred and Ninety and Paise Five Only'],
    ['100.50', 'Rupees One Hundred and Paise Fifty Only'],
  ])('%s', (value, words) => expect(amountInWords(value)).toBe(words))
})

describe('formatting', () => {
  it('uses Indian digit grouping', () => {
    expect(formatINR('125000')).toBe('₹1,25,000.00')
    expect(formatINR('999')).toBe('₹999.00')
    expect(formatINR('12345678.9')).toBe('₹1,23,45,678.90')
    expect(formatINR('-0.49')).toBe('-₹0.49')
    expect(formatINRShort('39960')).toBe('₹39,960')
    expect(formatINRShort('39960.5')).toBe('₹39,960.50')
    expect(formatNumber('108.000')).toBe('108')
    expect(formatNumber('23.29861')).toBe('23.299')
  })
  it('formats dates and uses the date in India', () => {
    expect(formatDate('2026-12-20')).toBe('20/12/2026')
    expect(todayInIndia(new Date('2026-12-31T18:29:00Z'))).toBe('2026-12-31')
    expect(todayInIndia(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01-01')
    expect(addDays('2026-12-20', 15)).toBe('2027-01-04')
  })
  it('formats and tidies sizes', () => {
    expect(formatFeetInches('108')).toBe('9′-0″')
    expect(formatFeetInches('54.5')).toBe('4′-6.5″')
    expect(normaliseFeetInches('4', '14')).toEqual({ feet: '5', inches: '2' })
    expect(normaliseFeetInches('', '30.5')).toEqual({ feet: '2', inches: '6.5' })
    expect(normaliseFeetInches('4', '6')).toEqual({ feet: '4', inches: '6' })
  })
})

describe('description', () => {
  it('describes the sample window', () => {
    expect(buildDescription(sampleQuotation().groups[0]!.specifications)).toBe(
      'Aluminium powder-coated white colour finish using two-track section, shutter section, plain section, interlock section, 2 × 1 box section, plain glass, wheel, guide, lock, handle, rubber and clip.',
    )
  })
  it('handles empty and partial selections', () => {
    expect(buildDescription(emptySpecifications())).toBe('')
    expect(buildDescription({ ...emptySpecifications(), colour: 'Black' })).toBe('Aluminium black colour finish.')
    expect(buildDescription({ ...emptySpecifications(), glassThickness: '5 mm' })).toBe('5 mm glass.')
  })
})

describe('validation', () => {
  const check = (change: (content: QuotationContent) => void, schema = quotationCompleteSchema) => {
    const content = sampleQuotation()
    change(content)
    const result = schema.safeParse(content)
    return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))
  }

  it('accepts the sample', () => expect(check(() => {})).toEqual([]))
  it('allows an incomplete draft but not an incomplete quotation', () => {
    const empty = (content: QuotationContent) => {
      content.customer.name = ''
      content.groups[0]!.rows[0]!.widthFt = ''
    }
    expect(check(empty, quotationDraftSchema)).toEqual([])
    expect(check(empty)).toEqual(['customer.name', 'groups.0.rows.0.widthFt'])
  })
  it.each<[string, (content: QuotationContent) => void, string]>([
    ['negative size', (c) => (c.groups[0]!.rows[0]!.widthFt = '-9'), 'groups.0.rows.0.widthFt'],
    ['fractional quantity', (c) => (c.groups[0]!.rows[0]!.quantity = '1.5'), 'groups.0.rows.0.quantity'],
    ['zero quantity', (c) => (c.groups[0]!.rows[0]!.quantity = '0'), 'groups.0.rows.0.quantity'],
    ['negative rate', (c) => (c.groups[0]!.rows[0]!.rate = '-1'), 'groups.0.rows.0.rate'],
    ['no products', (c) => (c.groups = []), 'groups'],
    ['discount over 100%', (c) => (c.discount = { type: 'percent', value: '101' }), 'discount.value'],
    ['discount over total', (c) => (c.discount = { type: 'fixed', value: '39960.01' }), 'discount.value'],
    ['GST without a rate', (c) => (c.gst = { mode: 'igst', rate: '' }), 'gst.rate'],
    ['early expiry', (c) => (c.validUntil = '2026-12-19'), 'validUntil'],
    ['bad email', (c) => (c.customer.email = 'name@'), 'customer.email'],
    ['bad PIN', (c) => (c.customer.pincode = '60003'), 'customer.pincode'],
    ['bad GSTIN', (c) => (c.customer.gstin = '33ABC'), 'customer.gstin'],
    ['bad phone', (c) => (c.customer.phone = '12345'), 'customer.phone'],
  ])('rejects %s', (_name, change, path) => expect(check(change)).toContain(path))

  it('understands Indian phone numbers', () => {
    for (const value of ['98402 20811', '+91 98402 20811', '09840220811', '919840220811', '044-26543210']) {
      expect(isPhone(value), value).toBe(true)
    }
    expect(normalisePhone('+91 98402-20811')).toBe('9840220811')
  })
})
