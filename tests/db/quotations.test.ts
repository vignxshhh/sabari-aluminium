import { beforeAll, describe, expect, it } from 'vitest'
import { calculationCases, caseToContent, sampleQuotation } from '../fixtures/quotation'
import { createDatabase } from './setup'

let database: Awaited<ReturnType<typeof createDatabase>>
beforeAll(async () => {
  database = await createDatabase()
})

describe('calculations match the app', () => {
  it.each(calculationCases)('$name', async (test) => {
    const rows = await database.db.query<{ totals: Record<string, string> }>(
      `select public.calculate_quotation($1) -> 'totals' as totals`,
      [JSON.stringify(caseToContent(test))],
    )
    for (const [key, value] of Object.entries(test.expected)) {
      expect(rows.rows[0]!.totals[key], key).toBe(value)
    }
  })

  it('agrees on 400 random quotations', async () => {
    const { calculateQuotation } = await import('@/domain/calculations')
    let seed = 42
    const random = (max: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % max
    const contents = Array.from({ length: 400 }, () =>
      caseToContent({
        name: 'random',
        groups: (['sqft', 'rft', 'piece'] as const).map((pricingMethod) => ({
          pricingMethod,
          rows: Array.from({ length: 1 + random(3) }, () => ({
            widthFt: String(random(20)),
            widthIn: (random(12000) / 1000).toString(),
            heightFt: String(random(12)),
            heightIn: (random(12000) / 1000).toString(),
            lengthFt: String(random(40)),
            lengthIn: (random(12000) / 1000).toString(),
            quantity: String(1 + random(50)),
            rate: (random(200000) / 100).toString(),
          })),
        })),
        charges: [
          { name: 'a', amount: (random(500000) / 100).toString(), taxable: true },
          { name: 'b', amount: (random(500000) / 100).toString(), taxable: false },
        ],
        discount: { type: 'percent', value: (random(10000) / 100).toString() },
        gst: { mode: random(2) ? 'igst' : 'cgst_sgst', rate: (random(2800) / 100).toString() },
        roundOff: random(2) === 1,
        roundingInches: ['0', '1', '3', '0.3', '7.25'][random(5)]!,
        expected: {},
      }),
    )
    const { rows } = await database.db.query<{ total: string }>(
      `select public.calculate_quotation(value) -> 'totals' ->> 'grandTotal' as total
       from jsonb_array_elements($1::jsonb) with ordinality order by ordinality`,
      [JSON.stringify(contents)],
    )
    expect(rows.map((row) => row.total)).toEqual(
      contents.map((content) => calculateQuotation(content).grandTotal.toFixed(2)),
    )
  })
})

describe('saving', () => {
  it('saves and reloads the sample at exactly 39,960', async () => {
    const saved = await database.save(sampleQuotation(), { status: 'sent' })
    const [row] = await database.as<typeof saved>('employee', 'select * from quotations where id = $1', [saved.id])
    expect(row!.grand_total).toBe('39960.00')
    expect(row!.content.groups[0]!.rows[0]).toMatchObject({ calc: { totalArea: '108.000', amount: '39960.00' } })
    expect(row!.content.customer.name).toBe('Brigade Xanadu Bonito')
    expect(row!.content.company.company_name).toBe('Sabari Aluminium')
    const customers = await database.as('employee', 'select * from customers where id = $1', [saved.customer_id])
    expect(customers).toHaveLength(1)
  })

  it('updates the same record when editing', async () => {
    const first = await database.save(sampleQuotation())
    const content = first.content
    content.groups[0]!.rows[0]!.quantity = '3'
    const second = await database.save(content, { id: first.id, version: first.version })
    expect(second).toMatchObject({ id: first.id, quotation_number: first.quotation_number, version: 2, grand_total: '59940.00' })
    expect(second.customer_id).toBe(first.customer_id)
    expect(second.revision_number).toBe(0)
  })

  it('treats a repeated save as the same save', async () => {
    const options = { id: crypto.randomUUID(), key: crypto.randomUUID() }
    const first = await database.save(sampleQuotation(), options)
    const again = await database.save(sampleQuotation(), options)
    expect(again).toMatchObject({ quotation_number: first.quotation_number, version: 1 })
  })

  it('refuses an outdated version, altered totals and bad input, changing nothing', async () => {
    const before = await counts()
    const saved = await database.save(sampleQuotation())
    const after = await counts()
    const attempt = (change: Parameters<typeof database.save>[1], edit?: (content: ReturnType<typeof sampleQuotation>) => void) => {
      const content = sampleQuotation()
      edit?.(content)
      return database.save(content, change)
    }
    await expect(attempt({ id: saved.id, version: 9 })).rejects.toThrow('changed by someone else')
    await expect(attempt({ total: '1.00' })).rejects.toThrow('does not match')
    await expect(attempt({ total: '0' }, (c) => (c.groups[0]!.rows[0]!.rate = '-370'))).rejects.toThrow('Invalid number')
    await expect(attempt({ total: '0' }, (c) => (c.groups[0]!.rows[0]!.quantity = '1.5'))).rejects.toThrow('whole number')
    await expect(attempt({ status: 'sent', total: '0' }, (c) => (c.discount = { type: 'fixed', value: '99999' }))).rejects.toThrow('Discount')
    await expect(attempt({ status: 'sent' }, (c) => (c.customer.name = ''))).rejects.toThrow('customer name')
    await expect(attempt({ status: 'sent' }, (c) => (c.groups[0]!.rows[0]!.heightFt = '0'))).rejects.toThrow('Complete every')
    await expect(attempt({}, (c) => (c.validUntil = '2020-01-01'))).rejects.toThrow('Valid until')
    await expect(attempt({}, (c) => (c.quotationDate = 'infinity'))).rejects.toThrow('valid date')
    await expect(attempt({}, (c) => (c.customer.phone = '123'))).rejects.toThrow('phone')
    await expect(attempt({}, (c) => (c.customer.email = 'x'))).rejects.toThrow('email')
    await expect(attempt({}, (c) => (c.customer.pincode = '1'))).rejects.toThrow('PIN')
    await expect(attempt({}, (c) => (c.customer.gstin = 'zz'))).rejects.toThrow('GSTIN')
    await expect(attempt({ status: 'sent' }, (c) => (c.customer.name = '\n'))).rejects.toThrow('customer name')
    await expect(attempt({ total: '0' }, (c) => ((c.groups as unknown[]) = [1]))).rejects.toThrow('expected format')
    expect(before.quotations + 1).toBe(after.quotations)
    expect(await counts()).toEqual(after)
  })

  it('accepts the same contact formats as the form, and a discount entered before prices', async () => {
    const content = sampleQuotation()
    content.customer = { ...content.customer, phone: '+91 98402 20811', alternatePhone: '044-26543210', email: 'a@b.in', pincode: '600037', gstin: '33abcde1234f1z5' }
    content.groups[0]!.rows[0]!.rate = ''
    content.discount = { type: 'fixed', value: '500' }
    expect((await database.save(content)).grand_total).toBe('0.00')
  })

  it('saves very large totals', async () => {
    const content = sampleQuotation()
    content.groups[0]!.pricingMethod = 'fixed'
    content.groups[0]!.rows = [1, 2].map(() => ({ ...content.groups[0]!.rows[0]!, fixedAmount: '999999999.99' }))
    expect((await database.save(content)).grand_total).toBe('1999999999.98')
  })

  const counts = async () =>
    (
      await database.db.query<{ quotations: number; customers: number; last: number }>(
        `select (select count(*) from quotations)::int quotations, (select count(*) from customers)::int customers,
          (select max(last_number) from quotation_sequences) last`,
      )
    ).rows[0]!
})

describe('history', () => {
  it('keeps the issued version when a sent quotation is edited', async () => {
    const sent = await database.save(sampleQuotation(), { status: 'sent' })
    sent.content.groups[0]!.rows[0]!.rate = '400'
    const edited = await database.save(sent.content, { id: sent.id, version: sent.version })
    expect(edited).toMatchObject({ status: 'draft', revision_number: 1, grand_total: '43200.00' })
    const revisions = await database.as<{ snapshot: { grand_total: number; status: string } }>(
      'employee', 'select * from quotation_revisions where quotation_id = $1', [sent.id])
    expect(revisions).toHaveLength(1)
    expect(Number(revisions[0]!.snapshot.grand_total)).toBe(39960)
    // Editing the draft again does not add another revision.
    const again = await database.save(edited.content, { id: sent.id, version: edited.version })
    expect(again.revision_number).toBe(1)
  })

  it('cannot return an issued quotation to draft without keeping it', async () => {
    const sent = await database.save(sampleQuotation(), { status: 'sent' })
    await expect(
      database.as('employee', `select set_quotation_status($1, 'draft', 1)`, [sent.id]),
    ).rejects.toThrow('Edit the quotation')
  })

  it('is not affected by later product, customer or company changes', async () => {
    const content = sampleQuotation()
    content.groups[0]!.productId = '00000000-0000-4000-8000-000000000001'
    const sent = await database.save(content, { status: 'sent' })
    await database.as('admin', `update products set default_rate = 999, description = 'x' where id = $1`, [content.groups[0]!.productId])
    await database.as('admin', `update company set company_name = 'New name', logo_path = 'new.png'`)
    await database.as('employee', `update customers set customer_name = 'New name', is_archived = true where id = $1`, [sent.customer_id])
    const [row] = await database.as('employee', 'select content, customer_name, grand_total from quotations where id = $1', [sent.id])
    expect(row).toEqual({ content: sent.content, customer_name: 'Brigade Xanadu Bonito', grand_total: '39960.00' })
    await database.as('admin', `update company set company_name = 'Sabari Aluminium', logo_path = null`)
  })
})

describe('numbering', () => {
  const setting = (sql: string) => database.db.exec(`update company set ${sql}`)
  const nextNumber = async () => (await database.save(sampleQuotation())).quotation_number

  it('counts up without gaps and restarts for a new period', async () => {
    const year = new Date().getFullYear()
    const [a, b] = [await nextNumber(), await nextNumber()]
    expect(a).toMatch(new RegExp(`^SA-\\d{4}-\\d{4}$`))
    expect(Number(b.slice(-4))).toBe(Number(a.slice(-4)) + 1)
    // Pretend everything so far was last year.
    await database.db.exec(`update quotations set quotation_number = 'OLD-' || quotation_number;
      update quotation_sequences set period = '${year - 1}'`)
    expect((await nextNumber()).endsWith('-0001')).toBe(true)
  })

  it('supports financial year, continuous, prefix and padding', async () => {
    await setting(`number_reset = 'financial'`)
    expect(await nextNumber()).toMatch(/^SA-\d{4}-\d{2}-0001$/)
    await setting(`number_reset = 'continuous', number_prefix = 'QT', number_padding = 6`)
    expect(await nextNumber()).toBe('QT-000001')
    await setting(`number_padding = 1`)
    await database.db.exec(`update quotation_sequences set last_number = 99999 where period = 'all'`)
    expect(await nextNumber()).toBe('QT-100000')
    await setting(`number_reset = 'calendar', number_prefix = 'SA', number_padding = 4`)
  })

  it('skips a number that is already taken', async () => {
    const used = await nextNumber()
    await database.db.exec(`update quotation_sequences set last_number = last_number - 1 where period !~ '-' and period <> 'all'
      and last_number = ${Number(used.slice(-4))}`)
    expect(await nextNumber()).not.toBe(used)
  })
})

describe('lists and dashboard', () => {
  it('shows a sent quotation past its date as expired', async () => {
    const content = { ...sampleQuotation(), quotationDate: '2020-01-01', validUntil: '2020-01-10' }
    const saved = await database.save(content, { status: 'sent' })
    const [row] = await database.as('employee', 'select status from quotation_list where id = $1', [saved.id])
    expect(row!.status).toBe('expired')
  })

  it('reports live figures and ignores archived quotations', async () => {
    type Stats = { stats: { total: number; customers: number; totalValue: string; acceptedValue: string; monthly: unknown[] } }
    const read = async () => (await database.as<Stats>('employee', 'select dashboard_stats() as stats'))[0]!.stats
    const before = await read()
    const saved = await database.save(sampleQuotation(), { status: 'accepted' })
    const after = await read()
    expect(after.total).toBe(before.total + 1)
    expect(Number(after.acceptedValue) - Number(before.acceptedValue)).toBe(39960)
    expect(after.monthly).toHaveLength(12)
    await database.as('employee', 'select set_quotation_archived($1, true)', [saved.id])
    // Saving also added a customer, who stays when the quotation is archived.
    expect(await read()).toEqual({ ...before, customers: after.customers })
    const [customer] = await database.as('employee', 'select quotation_count from customer_summary where id = $1', [saved.customer_id])
    expect(customer!.quotation_count).toBe(0)
  })
})
