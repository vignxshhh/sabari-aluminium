import { beforeAll, describe, expect, it } from 'vitest'
import { sampleQuotation } from '../fixtures/quotation'
import { type Actor, createDatabase, USERS } from './setup'

let database: Awaited<ReturnType<typeof createDatabase>>
let draftId: string
let sentId: string
beforeAll(async () => {
  database = await createDatabase()
  draftId = (await database.save(sampleQuotation())).id
  sentId = (await database.save(sampleQuotation(), { status: 'sent' })).id
  await database.as('employee', `insert into spec_options (list_name, value) values ('colour', 'Gold')`)
  await database.db.exec(`insert into storage.objects (bucket_id, name) values ('assets', 'logo.png')`)
})

const TABLES = ['profiles', 'company', 'customers', 'products', 'specification_templates', 'spec_options',
  'quotations', 'quotation_revisions', 'quotation_sequences', 'quotation_list', 'customer_summary']

/** True when the statement worked and touched at least one row. */
async function allowed(actor: Actor, sql: string) {
  try {
    return (await database.as(actor, sql)).length > 0
  } catch {
    return false
  }
}

describe('no access without an active account', () => {
  it.each(TABLES)('visitor cannot read %s', async (table) => {
    await expect(database.as('visitor', `select * from ${table}`)).rejects.toThrow('permission denied')
  })
  it.each(TABLES.filter((table) => table !== 'profiles'))('inactive user cannot read %s', async (table) => {
    expect(await allowed('inactive', `select * from ${table}`)).toBe(false)
  })
  it('an inactive user sees only their own profile', async () => {
    const rows = await database.as('inactive', 'select id from profiles')
    expect(rows).toEqual([{ id: USERS.inactive }])
  })
  it.each<Actor>(['visitor', 'inactive'])('%s cannot save or read files', async (actor) => {
    await expect(database.save(sampleQuotation(), { actor })).rejects.toThrow()
    expect(await allowed(actor, 'select * from storage.objects')).toBe(false)
  })
})

describe('admin-only actions', () => {
  const actions: [string, string][] = [
    ['change company', `update company set address = address returning id`],
    ['add product', `insert into products (product_name, category) values ('p', 'c') returning id`],
    ['change price', `update products set default_rate = default_rate returning id`],
    ['add template', `insert into specification_templates (template_name) values ('t') returning id`],
    ['change template', `update specification_templates set rate = rate returning id`],
    ['upload branding', `insert into storage.objects (bucket_id, name) values ('assets', 'x.png') returning id`],
    ['rename material option', `update spec_options set value = value returning id`],
    ['change staff', `select set_staff_access('${USERS.inactive}', 'Name', 'employee', false)`],
    ['restore', `select restore_backup('{"app":"sabari-aluminium","backupVersion":1,"customers":[],"products":[],"specification_templates":[],"spec_options":[],"quotations":[],"quotation_revisions":[],"quotation_sequences":[]}')`],
  ]
  it.each(actions)('%s', async (_name, sql) => {
    expect(await allowed('visitor', sql)).toBe(false)
    expect(await allowed('inactive', sql)).toBe(false)
    expect(await allowed('employee', sql)).toBe(false)
    expect(await allowed('admin', sql)).toBe(true)
  })
})

it('a copied login stops working as soon as its session ends', async () => {
  const other = await createDatabase()
  await other.save(sampleQuotation())
  expect(await other.as('admin', 'select id from quotations')).toHaveLength(1)
  await other.db.exec('delete from auth.sessions')
  for (const table of ['quotations', 'customers', 'profiles', 'company']) expect(await other.as('admin', `select * from ${table}`)).toEqual([])
  await expect(other.save(sampleQuotation())).rejects.toThrow('do not have access')
})

it('only admins remove material options, and a changed login email reaches the staff list', async () => {
  await database.as('employee', `insert into spec_options (list_name, value) values ('colour', 'Bronze')`)
  const remove = `delete from spec_options where value = 'Bronze' returning id`
  for (const actor of ['visitor', 'inactive', 'employee'] as const) expect(await allowed(actor, remove)).toBe(false)
  expect(await allowed('admin', `update spec_options set list_name = 'track' returning id`)).toBe(false)
  expect(await allowed('admin', remove)).toBe(true)
  await database.db.exec(`update auth.users set email = 'changed@test' where id = '${USERS.inactive}'`)
  expect(await database.as('admin', `select email from profiles where id = '${USERS.inactive}'`)).toEqual([{ email: 'changed@test' }])
})

describe('nobody can bypass the save function', () => {
  it.each([
    `update quotations set grand_total = 1 returning id`,
    `delete from quotations returning id`,
    `update quotation_revisions set snapshot = '{}' returning id`,
    `delete from quotation_revisions returning id`,
    `update quotation_sequences set last_number = 1 returning period`,
    `delete from customers returning id`,
    `delete from products returning id`,
    `update profiles set role = 'admin' returning id`,
    `update storage.objects set name = 'changed' returning id`,
    `delete from storage.objects returning id`,
    `select next_quotation_number()`,
    `select company_snapshot()`,
  ])('%s', async (sql) => {
    expect(await allowed('employee', sql)).toBe(false)
    expect(await allowed('admin', sql)).toBe(false)
  })
})

it('keeps visitors out of tables and functions added later', async () => {
  await database.db.exec(`create table public.later (id int); insert into public.later values (1);
    create function public.later_function() returns int language sql security definer as 'select 1'`)
  for (const actor of ['visitor', 'employee'] as const) {
    expect(await allowed(actor, 'select * from later')).toBe(false)
    expect(await allowed(actor, 'select later_function()')).toBe(false)
  }
})

describe('employees can do daily work', () => {
  it.each([
    `select * from company`,
    `select * from products`,
    `insert into customers (customer_name) values ('Walk-in') returning id`,
    `update customers set notes = 'x' returning id`,
    `insert into spec_options (list_name, value) values ('colour', 'Bronze') returning id`,
    `select dashboard_stats()`,
  ])('%s', async (sql) => expect(await allowed('employee', sql)).toBe(true))
})

describe('deleting and staff rules', () => {
  it('only an admin can delete, and only a draft that was never issued', async () => {
    const remove = (actor: Actor, id: string) => database.as(actor, 'select delete_quotation($1)', [id])
    await expect(remove('employee', draftId)).rejects.toThrow('Only an admin')
    await expect(remove('admin', sentId)).rejects.toThrow('Archive it instead')
    await remove('admin', draftId)
    expect(await allowed('admin', `select * from quotations where id = '${draftId}'`)).toBe(false)
  })
  it('keeps at least one active admin', async () => {
    await expect(
      database.as('admin', `select set_staff_access($1, 'Me', 'employee', true)`, [USERS.admin]),
    ).rejects.toThrow('at least one active admin')
  })
  it('blocks a deactivated employee at once', async () => {
    await database.as('admin', `select set_staff_access($1, 'E', 'employee', false)`, [USERS.employee])
    expect(await allowed('employee', 'select * from quotations')).toBe(false)
    await database.as('admin', `select set_staff_access($1, 'E', 'employee', true)`, [USERS.employee])
    expect(await allowed('employee', 'select * from quotations')).toBe(true)
  })
})
